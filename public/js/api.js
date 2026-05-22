/* ==========================================================================
   Mota Mandir Premium Client-Side API Utility Layer
   ========================================================================== */

const API = {
  // 1. Auth Endpoint Integrations
  async loginAdmin(email, password) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return await res.json();
  },

  async verifyAdminToken(token) {
    const res = await fetch('/api/auth/me', {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    return await res.json();
  },

  // 2. Announcements
  async getAnnouncements() {
    const res = await fetch('/api/announcements');
    return await res.json();
  },

  async getAllAnnouncements(token) {
    const res = await fetch('/api/announcements/all', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    return await res.json();
  },

  async createAnnouncement(token, text, priority) {
    const res = await fetch('/api/announcements', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ text, priority })
    });
    return await res.json();
  },

  async toggleAnnouncement(token, id) {
    const res = await fetch(`/api/announcements/toggle/${id}`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    return await res.json();
  },

  async deleteAnnouncement(token, id) {
    const res = await fetch(`/api/announcements/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    return await res.json();
  },

  // 3. Daily Darshan
  async getTodayDarshan() {
    const res = await fetch('/api/darshan/today');
    return await res.json();
  },

  async likeDarshan(id) {
    const res = await fetch(`/api/darshan/like/${id}`, {
      method: 'POST'
    });
    return await res.json();
  },

  async upsertDarshan(token, data) {
    const res = await fetch('/api/darshan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    return await res.json();
  },

  // 4. Live Stream System
  async getLiveStream() {
    const res = await fetch('/api/live');
    return await res.json();
  },

  async updateLiveStream(token, data) {
    const res = await fetch('/api/live', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    return await res.json();
  },

  // 5. Donation Flows
  async createDonationOrder(data) {
    const res = await fetch('/api/donations/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await res.json();
  },

  async verifyDonationPayment(razorpayOrderId, razorpayPaymentId, status) {
    const res = await fetch('/api/donations/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ razorpayOrderId, razorpayPaymentId, status })
    });
    return await res.json();
  },

  async getDonationLogs(token) {
    const res = await fetch('/api/donations', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    return await res.json();
  },

  // 6. Calendar Events
  async getEvents() {
    const res = await fetch('/api/events');
    return await res.json();
  },

  async createEvent(token, data) {
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    return await res.json();
  },

  async updateEvent(token, id, data) {
    const res = await fetch(`/api/events/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    return await res.json();
  },

  async deleteEvent(token, id) {
    const res = await fetch(`/api/events/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    return await res.json();
  },

  // 7. Media Gallery
  async getGallery(category) {
    const path = category ? `/api/gallery?category=${encodeURIComponent(category)}` : '/api/gallery';
    const res = await fetch(path);
    return await res.json();
  },

  async createGalleryItem(token, data) {
    const res = await fetch('/api/gallery', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });
    return await res.json();
  },

  async deleteGalleryItem(token, id) {
    const res = await fetch(`/api/gallery/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    return await res.json();
  },

  // 8. Seva Volunteers
  async registerVolunteer(data) {
    const res = await fetch('/api/volunteers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await res.json();
  },

  async getVolunteers(token) {
    const res = await fetch('/api/volunteers', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    return await res.json();
  },

  async updateVolunteer(token, id, status) {
    const res = await fetch(`/api/volunteers/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ status })
    });
    return await res.json();
  },

  async deleteVolunteer(token, id) {
    const res = await fetch(`/api/volunteers/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    return await res.json();
  },

  // 9. Dashboard Graph Analytics Stats
  async getDashboardStats(token) {
    const res = await fetch('/api/stats/dashboard', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    return await res.json();
  }
};
