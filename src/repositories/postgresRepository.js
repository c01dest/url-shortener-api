const { pool } = require('../config/db');

class PostgresRepository {
  async findUserByLogin(login) {
    const { rows } = await pool.query(
      'SELECT id, login, password_hash, created_at FROM users WHERE login = $1',
      [login]
    );
    return rows[0] || null;
  }

  async createUser(login, passwordHash) {
    const { rows } = await pool.query(
      'INSERT INTO users (login, password_hash) VALUES ($1, $2) RETURNING id, login, created_at',
      [login, passwordHash]
    );
    return rows[0];
  }

  async findLinkByCode(code) {
    const { rows } = await pool.query(
      'SELECT id, user_id, original_url, short_code, is_custom, expires_at, created_at FROM links WHERE short_code = $1',
      [code]
    );
    return rows[0] || null;
  }

  async createLink({ userId, originalUrl, shortCode, isCustom, expiresAt }) {
    const { rows } = await pool.query(
      `INSERT INTO links (user_id, original_url, short_code, is_custom, expires_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, user_id, original_url, short_code, is_custom, expires_at, created_at`,
      [userId, originalUrl, shortCode, isCustom, expiresAt || null]
    );
    return rows[0];
  }

  async getNextLinkSequenceValue() {
    const { rows } = await pool.query("SELECT nextval(pg_get_serial_sequence('links', 'id')) AS next_id");
    return Number(rows[0].next_id);
  }

  async createLinkWithId({ id, userId, originalUrl, shortCode, isCustom, expiresAt }) {
    const { rows } = await pool.query(
      `INSERT INTO links (id, user_id, original_url, short_code, is_custom, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, user_id, original_url, short_code, is_custom, expires_at, created_at`,
      [id, userId, originalUrl, shortCode, isCustom, expiresAt || null]
    );
    return rows[0];
  }

  async getUserLinks(userId) {
    const { rows } = await pool.query(
      `SELECT l.id, l.original_url, l.short_code, l.is_custom, l.expires_at, l.created_at,
              COUNT(c.id)::int AS total_clicks
       FROM links l
       LEFT JOIN clicks c ON c.link_id = l.id
       WHERE l.user_id = $1
       GROUP BY l.id
       ORDER BY l.created_at DESC`,
      [userId]
    );
    return rows;
  }

  async recordClick({ linkId, ipAddress, userAgent }) {
    await pool.query(
      'INSERT INTO clicks (link_id, ip_address, user_agent) VALUES ($1, $2, $3)',
      [linkId, ipAddress, userAgent]
    );
  }

  async getLinkStats(linkId) {
    const countRes = await pool.query(
      'SELECT COUNT(*)::int AS total_clicks FROM clicks WHERE link_id = $1',
      [linkId]
    );
    const recentRes = await pool.query(
      `SELECT clicked_at, ip_address, user_agent
       FROM clicks
       WHERE link_id = $1
       ORDER BY clicked_at DESC, id DESC
       LIMIT 10`,
      [linkId]
    );
    return {
      totalClicks: countRes.rows[0].total_clicks,
      recentClicks: recentRes.rows.map((r) => ({
        clickedAt: r.clicked_at,
        ipAddress: r.ip_address,
        userAgent: r.user_agent
      }))
    };
  }

  async deleteLinkById(linkId) {
    await pool.query('DELETE FROM links WHERE id = $1', [linkId]);
  }
}

module.exports = PostgresRepository;
