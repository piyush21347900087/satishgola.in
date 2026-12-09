const express = require('express');
const { z } = require('zod');
const { query } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { requireTeacherPermission } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const { slugify, extractVideoEmbed } = require('../utils/csvExport');
const { logAudit } = require('../utils/audit');

const router = express.Router();

router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await query(
      `SELECT pc.*,
              (SELECT COUNT(*) FROM portfolios p WHERE p.category_id = pc.id AND p.is_published = 1) AS video_count
       FROM portfolio_categories pc
       ORDER BY pc.sort_order ASC, pc.name ASC`
    );
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(48, Math.max(1, Number(req.query.limit || 12)));
    const offset = (page - 1) * limit;
    const { category, search, featured, popular, includeUnpublished } = req.query;

    const where = [];
    const params = [];

    if (!includeUnpublished) {
      where.push('p.is_published = 1');
    }
    if (category && category !== 'all') {
      where.push('pc.slug = ?');
      params.push(category);
    }
    if (featured === 'true' || featured === '1') {
      where.push('p.is_featured = 1');
    }
    if (popular === 'true' || popular === '1') {
      where.push('p.is_popular = 1');
    }
    if (search) {
      where.push('(p.title LIKE ? OR p.description LIKE ? OR p.tags LIKE ? OR p.client_name LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const countRows = await query(
      `SELECT COUNT(*) AS total
       FROM portfolios p
       JOIN portfolio_categories pc ON pc.id = p.category_id
       ${whereClause}`,
      params
    );
    const total = countRows[0].total;

    const orderBy = popular === 'true' ? 'p.views_count DESC, p.created_at DESC' : 'p.is_featured DESC, p.created_at DESC';
    const items = await query(
      `SELECT p.*, pc.name AS category_name, pc.slug AS category_slug
       FROM portfolios p
       JOIN portfolio_categories pc ON pc.id = p.category_id
       ${whereClause}
       ORDER BY ${orderBy}
       LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    res.json({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:slug', async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT p.*, pc.name AS category_name, pc.slug AS category_slug
       FROM portfolios p
       JOIN portfolio_categories pc ON pc.id = p.category_id
       WHERE p.slug = ? AND p.is_published = 1 LIMIT 1`,
      [req.params.slug]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Portfolio video not found' });
    }
    const video = rows[0];
    await query('UPDATE portfolios SET views_count = views_count + 1 WHERE id = ?', [video.id]);

    const related = await query(
      `SELECT p.*, pc.name AS category_name, pc.slug AS category_slug
       FROM portfolios p
       JOIN portfolio_categories pc ON pc.id = p.category_id
       WHERE p.is_published = 1 AND p.id != ? AND p.category_id = ?
       ORDER BY p.created_at DESC LIMIT 4`,
      [video.id, video.category_id]
    );

    res.json({ video: { ...video, views_count: video.views_count + 1 }, related });
  } catch (err) {
    next(err);
  }
});

const portfolioSchema = z.object({
  category_id: z.coerce.number().int().positive(),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(5000).optional().or(z.literal('')),
  video_source: z.enum(['youtube', 'vimeo', 'hosted']),
  video_url: z.string().trim().min(3).max(500),
  thumbnail_url: z.string().trim().max(500).optional().or(z.literal('')),
  duration: z.string().trim().max(30).optional().or(z.literal('')),
  client_name: z.string().trim().max(150).optional().or(z.literal('')),
  project_date: z.string().optional().or(z.literal('')),
  tags: z.string().trim().max(300).optional().or(z.literal('')),
  is_featured: z.boolean().optional(),
  is_popular: z.boolean().optional(),
  is_published: z.boolean().optional(),
});

router.post(
  '/',
  requireAuth,
  requireTeacherPermission('can_manage_portfolio'),
  validate(portfolioSchema),
  async (req, res, next) => {
    try {
      const b = req.body;
      const baseSlug = slugify(b.title);
      const slug = `${baseSlug}-${Date.now().toString(36)}`;
      const embedId = extractVideoEmbed(b.video_source, b.video_url);

      const resInsert = await query(
        `INSERT INTO portfolios
         (category_id, title, slug, description, video_source, video_url, embed_id, thumbnail_url, duration, client_name, project_date, tags, is_featured, is_popular, is_published, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          b.category_id,
          b.title,
          slug,
          b.description || null,
          b.video_source,
          b.video_url,
          embedId,
          b.thumbnail_url || null,
          b.duration || null,
          b.client_name || null,
          b.project_date || null,
          b.tags || null,
          b.is_featured ? 1 : 0,
          b.is_popular ? 1 : 0,
          b.is_published !== false ? 1 : 0,
          req.user.id,
        ]
      );
      await logAudit({
        userId: req.user.id,
        action: 'PORTFOLIO_CREATED',
        entityType: 'portfolio',
        entityId: resInsert.insertId,
        req,
      });
      res.status(201).json({ id: resInsert.insertId, slug, message: 'Portfolio video added' });
    } catch (err) {
      next(err);
    }
  }
);

router.put(
  '/:id',
  requireAuth,
  requireTeacherPermission('can_manage_portfolio'),
  validate(portfolioSchema.partial()),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const existing = await query('SELECT * FROM portfolios WHERE id = ? LIMIT 1', [id]);
      if (existing.length === 0) return res.status(404).json({ error: 'Portfolio video not found' });

      const cur = existing[0];
      const b = req.body;
      const source = b.video_source ?? cur.video_source;
      const url = b.video_url ?? cur.video_url;
      const embedId = extractVideoEmbed(source, url);

      await query(
        `UPDATE portfolios SET
           category_id = ?, title = ?, description = ?, video_source = ?, video_url = ?, embed_id = ?,
           thumbnail_url = ?, duration = ?, client_name = ?, project_date = ?, tags = ?,
           is_featured = ?, is_popular = ?, is_published = ?
         WHERE id = ?`,
        [
          b.category_id ?? cur.category_id,
          b.title ?? cur.title,
          b.description !== undefined ? b.description : cur.description,
          source,
          url,
          embedId,
          b.thumbnail_url !== undefined ? b.thumbnail_url : cur.thumbnail_url,
          b.duration !== undefined ? b.duration : cur.duration,
          b.client_name !== undefined ? b.client_name : cur.client_name,
          b.project_date !== undefined ? (b.project_date || null) : cur.project_date,
          b.tags !== undefined ? b.tags : cur.tags,
          b.is_featured !== undefined ? (b.is_featured ? 1 : 0) : cur.is_featured,
          b.is_popular !== undefined ? (b.is_popular ? 1 : 0) : cur.is_popular,
          b.is_published !== undefined ? (b.is_published ? 1 : 0) : cur.is_published,
          id,
        ]
      );
      await logAudit({ userId: req.user.id, action: 'PORTFOLIO_UPDATED', entityType: 'portfolio', entityId: id, req });
      res.json({ message: 'Portfolio video updated' });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/:id',
  requireAuth,
  requireTeacherPermission('can_manage_portfolio'),
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      await query('DELETE FROM portfolios WHERE id = ?', [id]);
      await logAudit({ userId: req.user.id, action: 'PORTFOLIO_DELETED', entityType: 'portfolio', entityId: id, req });
      res.json({ message: 'Portfolio video deleted' });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
