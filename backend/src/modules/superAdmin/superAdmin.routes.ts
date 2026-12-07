import type { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { recordAdminAuditLog } from '../../lib/audit.js';
import { hashPassword } from '../../lib/auth.js';
import { ALL_PERMISSIONS, DEFAULT_ADMIN_PERMISSIONS } from '../../lib/permissions.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';

export const superAdminRouter = Router();

// Strictly SUPER_ADMIN only — normal ADMINs can never access or self-elevate
superAdminRouter.use('/super-admin', requireAuth, requireRole('SUPER_ADMIN'));

superAdminRouter.get('/super-admin/overview', async (_req, res, next) => {
  try {
    const [
      totalRevenueAgg,
      totalOrders,
      totalCustomers,
      totalAdmins,
      pendingRefunds,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.order.aggregate({
        where: { paymentStatus: 'SUCCEEDED' },
        _sum: { totalMinor: true },
      }),
      prisma.order.count(),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.user.count({ where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } } }),
      prisma.returnRequest.count({ where: { status: 'REQUESTED' } }),
      prisma.adminAuditLog.findMany({
        take: 15,
        orderBy: { createdAt: 'desc' },
        include: { actor: { select: { name: true, email: true, role: true } } },
      }),
    ]);

    res.json({
      summary: {
        totalRevenueMinor: totalRevenueAgg._sum.totalMinor ?? 0,
        totalOrders,
        totalCustomers,
        totalAdmins,
        pendingRefunds,
      },
      recentAuditLogs,
      availablePermissions: ALL_PERMISSIONS,
    });
  } catch (err) {
    next(err);
  }
});

// Admin Management
superAdminRouter.get('/super-admin/admins', async (_req, res, next) => {
  try {
    const admins = await prisma.user.findMany({
      where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        customPermissions: true,
        createdAt: true,
      },
    });
    res.json({ admins, availablePermissions: ALL_PERMISSIONS });
  } catch (err) {
    next(err);
  }
});

superAdminRouter.post('/super-admin/admins', async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(100),
      email: z.string().trim().email().max(160),
      password: z.string().min(10).max(128),
      permissions: z.array(z.string()).optional(),
    });
    const data = schema.parse(req.body);
    const email = data.email.toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new AppError(409, 'EMAIL_EXISTS', 'User with this email already exists.');

    const permissions = (data.permissions ?? DEFAULT_ADMIN_PERMISSIONS).filter((p) =>
      ALL_PERMISSIONS.includes(p as never)
    );

    const passwordHash = await hashPassword(data.password);
    const admin = await prisma.user.create({
      data: {
        name: data.name,
        email,
        passwordHash,
        role: 'ADMIN',
        status: 'ACTIVE',
        emailVerified: true,
        customPermissions: permissions as Prisma.InputJsonValue,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        customPermissions: true,
      },
    });

    await recordAdminAuditLog({
      actorId: req.user!.id,
      action: 'ADMIN_CREATED',
      entityType: 'User',
      entityId: admin.id,
      details: { email: admin.email, permissions },
      req,
    });

    res.status(201).json({ admin });
  } catch (err) {
    next(err);
  }
});

superAdminRouter.patch('/super-admin/admins/:id', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (id === req.user!.id && req.body.status && req.body.status !== 'ACTIVE') {
      throw new AppError(400, 'CANNOT_SUSPEND_SELF', 'You cannot suspend or deactivate yourself.');
    }

    const schema = z.object({
      status: z.enum(['ACTIVE', 'SUSPENDED', 'DEACTIVATED']).optional(),
      permissions: z.array(z.string()).optional(),
    });
    const data = schema.parse(req.body);

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target || target.role === 'CUSTOMER') {
      throw new AppError(404, 'ADMIN_NOT_FOUND', 'Administrator account not found.');
    }
    if (target.role === 'SUPER_ADMIN' && data.status && data.status !== 'ACTIVE') {
      throw new AppError(
        400,
        'CANNOT_DISABLE_SUPER_ADMIN',
        'Cannot disable a Super Admin account.'
      );
    }

    const permissions = data.permissions?.filter((p) => ALL_PERMISSIONS.includes(p as never));

    const updated = await prisma.user.update({
      where: { id },
      data: {
        status: data.status,
        customPermissions: permissions ? (permissions as Prisma.InputJsonValue) : undefined,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        customPermissions: true,
      },
    });

    await recordAdminAuditLog({
      actorId: req.user!.id,
      action: 'ADMIN_UPDATED',
      entityType: 'User',
      entityId: id,
      details: data,
      req,
    });

    res.json({ admin: updated });
  } catch (err) {
    next(err);
  }
});

superAdminRouter.delete('/super-admin/admins/:id', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (id === req.user!.id) {
      throw new AppError(
        400,
        'CANNOT_DELETE_SELF',
        'Cannot deactivate your own Super Admin account.'
      );
    }

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target || target.role !== 'ADMIN') {
      throw new AppError(404, 'ADMIN_NOT_FOUND', 'Admin account not found.');
    }

    // Safe deactivation preserves audit trail integrity
    const deactivated = await prisma.user.update({
      where: { id },
      data: { status: 'DEACTIVATED' },
      select: { id: true, email: true, status: true },
    });

    await recordAdminAuditLog({
      actorId: req.user!.id,
      action: 'ADMIN_DEACTIVATED',
      entityType: 'User',
      entityId: id,
      req,
    });

    res.json({ admin: deactivated });
  } catch (err) {
    next(err);
  }
});

// Payments & Refunds
superAdminRouter.get('/super-admin/payments', async (_req, res, next) => {
  try {
    const payments = await prisma.payment.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            guestEmail: true,
            user: { select: { name: true, email: true } },
          },
        },
      },
    });
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

superAdminRouter.post('/super-admin/orders/:orderId/refund', async (req, res, next) => {
  try {
    const schema = z.object({ reason: z.string().trim().min(3).max(300) });
    const { reason } = schema.parse(req.body);
    const orderId = String(req.params.orderId);

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });
    if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');

    const updated = await prisma.$transaction(async (tx) => {
      await tx.payment.updateMany({
        where: { orderId, status: 'SUCCEEDED' },
        data: { status: 'REFUNDED' },
      });

      const nextOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'REFUNDED',
          paymentStatus: 'REFUNDED',
          statusHistory: {
            create: {
              status: 'REFUNDED',
              note: `Refund processed by Super Admin: ${reason}`,
              actorId: req.user!.id,
            },
          },
        },
      });

      await tx.returnRequest.updateMany({
        where: { orderId },
        data: { status: 'REFUNDED', adminNote: reason },
      });

      return nextOrder;
    });

    await recordAdminAuditLog({
      actorId: req.user!.id,
      action: 'ORDER_REFUNDED',
      entityType: 'Order',
      entityId: orderId,
      details: { reason, totalMinor: order.totalMinor },
      req,
    });

    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

// Sales Reports & CSV Export
superAdminRouter.get('/super-admin/reports', async (req, res, next) => {
  try {
    const format = req.query.format === 'csv' ? 'csv' : 'json';
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, email: true } },
        items: true,
      },
    });

    if (format === 'csv') {
      const header = 'OrderNumber,Date,CustomerEmail,Status,PaymentStatus,TotalINR\n';
      const rows = orders
        .map((o) => {
          const email = o.user?.email ?? o.guestEmail ?? '';
          const totalInr = (o.totalMinor / 100).toFixed(2);
          return `${o.orderNumber},${o.createdAt.toISOString()},${email},${o.status},${o.paymentStatus},${totalInr}`;
        })
        .join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="heritage-vastra-sales-report.csv"'
      );
      res.send(header + rows);
      return;
    }

    const totalRevenue = orders
      .filter((o) => o.paymentStatus === 'SUCCEEDED')
      .reduce((acc, o) => acc + o.totalMinor, 0);

    res.json({
      totalOrders: orders.length,
      totalRevenueMinor: totalRevenue,
      orders,
    });
  } catch (err) {
    next(err);
  }
});

// Audit Logs
superAdminRouter.get('/super-admin/audit-logs', async (_req, res, next) => {
  try {
    const logs = await prisma.adminAuditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { actor: { select: { name: true, email: true, role: true } } },
    });
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

// Website, Shipping & Payment Settings
superAdminRouter.get('/super-admin/settings', async (_req, res, next) => {
  try {
    const rows = await prisma.websiteSetting.findMany();
    res.json({ settings: Object.fromEntries(rows.map((r) => [r.key, r.value])) });
  } catch (err) {
    next(err);
  }
});

superAdminRouter.put('/super-admin/settings/:key', async (req, res, next) => {
  try {
    const key = z.enum(['storefront', 'shipping', 'payment']).parse(req.params.key);
    const value = z.record(z.string(), z.unknown()).parse(req.body);

    const setting = await prisma.websiteSetting.upsert({
      where: { key },
      update: { value: value as Prisma.InputJsonValue },
      create: { key, value: value as Prisma.InputJsonValue },
    });

    await recordAdminAuditLog({
      actorId: req.user!.id,
      action: 'SETTING_UPDATED',
      entityType: 'WebsiteSetting',
      entityId: key,
      details: value,
      req,
    });

    res.json({ setting });
  } catch (err) {
    next(err);
  }
});
