/**
 * In-memory репозиторий для автономного запуска интеграционных тестов без внешней СУБД.
 */
class MemoryRepository {
  constructor() {
    this.users = [];
    this.links = [];
    this.clicks = [];
    this.userSeq = 1;
    this.linkSeq = 1000;
    this.clickSeq = 1;
  }

  async findUserByLogin(login) {
    return this.users.find((u) => u.login === login) || null;
  }

  async createUser(login, passwordHash) {
    const user = {
      id: this.userSeq++,
      login,
      password_hash: passwordHash,
      created_at: new Date().toISOString()
    };
    this.users.push(user);
    return { id: user.id, login: user.login, created_at: user.created_at };
  }

  async findLinkByCode(code) {
    return this.links.find((l) => l.short_code === code) || null;
  }

  async getNextLinkSequenceValue() {
    return this.linkSeq++;
  }

  async createLink({ userId, originalUrl, shortCode, isCustom, expiresAt }) {
    const id = this.linkSeq++;
    return this.createLinkWithId({ id, userId, originalUrl, shortCode, isCustom, expiresAt });
  }

  async createLinkWithId({ id, userId, originalUrl, shortCode, isCustom, expiresAt }) {
    const link = {
      id,
      user_id: userId,
      original_url: originalUrl,
      short_code: shortCode,
      is_custom: Boolean(isCustom),
      expires_at: expiresAt || null,
      created_at: new Date().toISOString()
    };
    this.links.push(link);
    return link;
  }

  async getUserLinks(userId) {
    return this.links
      .filter((l) => l.user_id === userId)
      .map((l) => ({
        ...l,
        total_clicks: this.clicks.filter((c) => c.link_id === l.id).length
      }))
      .reverse();
  }

  async recordClick({ linkId, ipAddress, userAgent }) {
    this.clicks.push({
      id: this.clickSeq++,
      link_id: linkId,
      clicked_at: new Date().toISOString(),
      ip_address: ipAddress,
      user_agent: userAgent
    });
  }

  async getLinkStats(linkId) {
    const matching = this.clicks.filter((c) => c.link_id === linkId);
    const recent = matching
      .slice(-10)
      .reverse()
      .map((c) => ({
        clickedAt: c.clicked_at,
        ipAddress: c.ip_address,
        userAgent: c.user_agent
      }));
    return {
      totalClicks: matching.length,
      recentClicks: recent
    };
  }

  async deleteLinkById(linkId) {
    this.links = this.links.filter((l) => l.id !== linkId);
    this.clicks = this.clicks.filter((c) => c.link_id !== linkId);
  }
}

module.exports = MemoryRepository;
