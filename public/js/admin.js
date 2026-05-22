/* ==========================================================================
   Shri Mota Mandir SaaS Admin Panel Client Orchestrator
   ========================================================================== */

document.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('adminToken');
  const email = localStorage.getItem('adminEmail');
  const loader = document.getElementById('dashboard-loader');
  const displayEmail = document.getElementById('admin-display-email');

  // 1. Session Authorization Gate
  if (!token) {
    window.location.href = '/admin/index.html';
    return;
  }

  try {
    const authRes = await API.verifyAdminToken(token);
    if (!authRes || !authRes.success) {
      throw new Error('De-authorized session token');
    }
    
    // Display active admin
    if (displayEmail && email) {
      displayEmail.innerText = email;
    }
    
    // Fade out and remove load screen
    if (loader) {
      loader.style.opacity = '0';
      setTimeout(() => {
        loader.style.display = 'none';
      }, 500);
    }
  } catch (err) {
    console.error('Session gate trigger:', err);
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminEmail');
    window.location.href = '/admin/index.html';
    return;
  }

  // Initialize Modules & Event Listeners
  initTabNavigation();
  initLogout();
  
  // Hydrate Data on Load
  await refreshDashboardStats();
  await refreshLiveStreamDetails();
  await refreshDailyDarshanDetails();
  await refreshAnnouncements();
  await refreshEvents();
  await refreshVolunteers();
  await refreshDonations();
});

/* ==========================================================================
   1. Interactive Sidebar Tab Switching
   ========================================================================== */
function initTabNavigation() {
  const menuButtons = document.querySelectorAll('.sidebar-menu button');
  const sections = document.querySelectorAll('.dashboard-section');
  const headerTitle = document.getElementById('dashboard-title');

  menuButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetSection = btn.getAttribute('data-section');
      
      // Update sidebar visual states
      menuButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      // Update dynamic main viewport title
      if (headerTitle) {
        headerTitle.innerText = btn.innerText.trim();
      }

      // Toggle viewport sections
      sections.forEach(sec => {
        if (sec.id === `section-${targetSection}`) {
          sec.classList.add('active');
        } else {
          sec.classList.remove('active');
        }
      });
    });
  });
}

/* ==========================================================================
   2. Admin Session De-authentication (Logout)
   ========================================================================== */
function initLogout() {
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      if (confirm('Are you sure you want to terminate this secure session?')) {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminEmail');
        window.location.href = '/admin/index.html';
      }
    });
  }
}

/* ==========================================================================
   3. SaaS Metrics & Dynamic SVG Vector Chart Generators
   ========================================================================== */
async function refreshDashboardStats() {
  const token = localStorage.getItem('adminToken');
  try {
    const data = await API.getDashboardStats(token);
    if (data && data.success) {
      // 1. Update metric widgets
      document.getElementById('metric-visitors').innerText = data.stats.totalVisitors.toLocaleString() || '0';
      document.getElementById('metric-donations').innerText = '₹' + data.stats.totalDonations.toLocaleString() || '₹0';
      document.getElementById('metric-volunteers').innerText = data.stats.totalVolunteers.toLocaleString() || '0';
      
      // Find count of announcements in DOM or retrieve standard
      // Actually we have direct stats: stats.liveStatus, stats.upcomingEvents etc.
      // But let's show upcoming events or announcements count.
      // Let's use database results. 
      // We can also retrieve announcements lists dynamically to get count, or set a clean default.
      
      // 2. Render Custom SVG line graph (7-Day Traffic)
      renderVisitorLineChart(data.charts.visitorTrend);
      
      // 3. Render Custom SVG donut chart (Donation Categories Share)
      renderDonationDonutChart(data.charts.donationDistribution);
    }
  } catch (err) {
    console.error('Failed to load stats details:', err);
  }
}

// Draw responsive glowing 7-Day Line Chart using raw SVG strings
function renderVisitorLineChart(trendData) {
  const container = document.getElementById('visitor-chart');
  if (!container) return;

  if (!trendData || trendData.length === 0) {
    container.innerHTML = `<div style="text-align:center; padding-top:4rem; color:var(--text-muted);">No traffic logs recorded yet.</div>`;
    return;
  }

  const width = 550;
  const height = 220;
  const paddingX = 45;
  const paddingY = 30;

  // Calculate scales
  const hitsArray = trendData.map(d => d.hits);
  const maxHits = Math.max(...hitsArray, 10); // Minimum scale height is 10 hits
  
  // Create coordinates mapping
  const points = trendData.map((d, index) => {
    const x = paddingX + (index * (width - paddingX * 2) / (trendData.length - 1));
    const y = height - paddingY - (d.hits * (height - paddingY * 2) / maxHits);
    return { x, y, date: d.date, hits: d.hits };
  });

  // Build path strings
  let pathD = `M ${points[0].x} ${points[0].y}`;
  let areaD = `M ${points[0].x} ${height - paddingY} L ${points[0].x} ${points[0].y}`;
  
  for (let i = 1; i < points.length; i++) {
    pathD += ` L ${points[i].x} ${points[i].y}`;
    areaD += ` L ${points[i].x} ${points[i].y}`;
  }
  
  areaD += ` L ${points[points.length - 1].x} ${height - paddingY} Z`;

  // Draw Gridlines and axis
  let grids = '';
  const divisions = 4;
  for (let i = 0; i <= divisions; i++) {
    const yVal = paddingY + (i * (height - paddingY * 2) / divisions);
    const hitVal = Math.round(maxHits - (i * maxHits / divisions));
    grids += `
      <line x1="${paddingX}" y1="${yVal}" x2="${width - paddingX}" y2="${yVal}" stroke="rgba(0,0,0,0.08)" stroke-width="1"/>
      <text x="${paddingX - 10}" y="${yVal + 4}" fill="var(--text-muted)" font-size="9" text-anchor="end" font-family="var(--font-alt)">${hitVal}</text>
    `;
  }

  // Draw Dates axis
  let datesAxis = '';
  points.forEach((p) => {
    // Format YYYY-MM-DD to short MM/DD
    const dateParts = p.date.split('-');
    const shortDate = dateParts.length > 2 ? `${dateParts[1]}/${dateParts[2]}` : p.date;
    
    datesAxis += `
      <text x="${p.x}" y="${height - 10}" fill="var(--text-muted)" font-size="9" text-anchor="middle" font-family="var(--font-alt)">${shortDate}</text>
      <circle cx="${p.x}" cy="${p.y}" r="4" fill="var(--primary-gold)" stroke="var(--dark-bg)" stroke-width="1.5" style="cursor:pointer;" title="${p.hits} hits"/>
    `;
  });

  const svgString = `
    <svg viewBox="0 0 ${width} ${height}" width="100%" height="100%">
      <defs>
        <!-- Glowing Burgundy/Gold Line Gradient -->
        <linearGradient id="line-grad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#7A0C1E" />
          <stop offset="100%" stop-color="#D4AF37" />
        </linearGradient>
        
        <!-- Fading Area Under Gradient -->
        <linearGradient id="area-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#7A0C1E" stop-opacity="0.20" />
          <stop offset="100%" stop-color="#7A0C1E" stop-opacity="0.0" />
        </linearGradient>
      </defs>
      
      <!-- Gridlines -->
      ${grids}
      
      <!-- Area path -->
      <path d="${areaD}" fill="url(#area-grad)" />
      
      <!-- Line path -->
      <path d="${pathD}" fill="none" stroke="url(#line-grad)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
      
      <!-- Axis coordinate points -->
      ${datesAxis}
    </svg>
  `;

  container.innerHTML = svgString;
}

// Draw premium responsive Donut Chart using SVG coordinates
function renderDonationDonutChart(distribution) {
  const container = document.getElementById('donations-chart');
  if (!container) return;

  if (!distribution || distribution.length === 0) {
    container.innerHTML = `<div style="text-align:center; padding-top:4rem; color:var(--text-muted);">No transaction ledgers captured.</div>`;
    return;
  }

  // Check total amount sum
  const totalSum = distribution.reduce((sum, item) => sum + item.total, 0);
  if (totalSum === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding-top:3.5rem; color:var(--text-muted);">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--primary-gold)" stroke-width="1.5" style="margin-bottom:10px;">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <p style="font-size:0.9rem; font-family:var(--font-alt);">Waiting for completed donations...</p>
      </div>
    `;
    return;
  }

  const colors = ['#7A0C1E', '#D4AF37', '#E6A100', '#A84C32']; // Burgundy, Antique Gold, Amber, Terracotta
  let currentOffset = 0;
  const radius = 60;
  const circumference = 2 * Math.PI * radius; // Approx 376.99
  
  let donutSegments = '';
  let legends = '';

  distribution.forEach((item, index) => {
    const percentage = item.total / totalSum;
    const strokeDash = percentage * circumference;
    const strokeOffset = circumference - strokeDash + currentOffset;
    currentOffset -= strokeDash;

    const percentText = (percentage * 100).toFixed(0) + '%';
    const color = colors[index % colors.length];

    donutSegments += `
      <circle cx="100" cy="100" r="${radius}" 
              fill="transparent" 
              stroke="${color}" 
              stroke-width="16" 
              stroke-dasharray="${strokeDash} ${circumference - strokeDash}" 
              stroke-dashoffset="${strokeOffset}" 
              transform="rotate(-90 100 100)"
              style="transition: stroke-width 0.3s ease; cursor:pointer;"
              onmouseover="this.setAttribute('stroke-width', '20')"
              onmouseout="this.setAttribute('stroke-width', '16')">
      </circle>
    `;

    legends += `
      <div style="display:flex; align-items:center; gap:8px; font-family:var(--font-alt); font-size:0.8rem; color:var(--text-light);">
        <span style="width:10px; height:10px; background:${color}; border-radius:50%; display:inline-block;"></span>
        <strong style="color:${color}; font-weight:600;">${percentText}</strong>
        <span style="color:var(--text-muted);">${item.category.replace(' Donation', '')}: ₹${item.total.toLocaleString()}</span>
      </div>
    `;
  });

  const layoutHTML = `
    <div style="display:flex; align-items:center; gap:1.5rem; width:100%; height:100%;">
      <div style="width: 150px; height: 150px;">
        <svg viewBox="0 0 200 200" width="100%" height="100%">
          <circle cx="100" cy="100" r="${radius}" fill="transparent" stroke="rgba(0,0,0,0.06)" stroke-width="16"></circle>
          ${donutSegments}
          <text x="100" y="105" fill="var(--text-dark)" font-size="12" font-weight="700" text-anchor="middle" font-family="var(--font-display)">DONATIONS</text>
        </svg>
      </div>
      <div style="display:flex; flex-direction:column; gap:8px; flex:1;">
        ${legends}
      </div>
    </div>
  `;

  container.innerHTML = layoutHTML;
}

/* ==========================================================================
   4. Live Aarti Broadcast Modules
   ========================================================================== */
async function refreshLiveStreamDetails() {
  const liveTitle = document.getElementById('live-title');
  const liveUrl = document.getElementById('live-url');
  const liveThumbnail = document.getElementById('live-thumbnail');
  const liveActiveToggle = document.getElementById('live-active-toggle');
  const liveStatusLbl = document.getElementById('live-status-lbl');

  try {
    const data = await API.getLiveStream();
    if (data && data.success && data.data) {
      if (liveTitle) liveTitle.value = data.data.title || '';
      if (liveUrl) liveUrl.value = data.data.youtubeUrl || '';
      if (liveThumbnail) liveThumbnail.value = data.data.thumbnail || '';
      
      if (liveActiveToggle) {
        liveActiveToggle.checked = data.data.isActive || false;
        updateLiveLabel(data.data.isActive, liveStatusLbl);
      }
    }
  } catch (err) {
    console.error('Failed to load stream details:', err);
  }
}

function updateLiveLabel(isActive, labelElement) {
  if (!labelElement) return;
  if (isActive) {
    labelElement.innerText = 'LIVE BROADCASTING';
    labelElement.style.color = '#10B981'; // Green
  } else {
    labelElement.innerText = 'STANDBY STATE';
    labelElement.style.color = '#EF4444'; // Red
  }
}

// Submit live updates
const liveStreamForm = document.getElementById('live-stream-form');
if (liveStreamForm) {
  liveStreamForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    const title = document.getElementById('live-title').value;
    const youtubeUrl = document.getElementById('live-url').value;
    const thumbnail = document.getElementById('live-thumbnail').value;
    const isActive = document.getElementById('live-active-toggle').checked;

    try {
      const res = await API.updateLiveStream(token, { title, youtubeUrl, thumbnail, isActive });
      if (res && res.success) {
        alert('Broadcast stream parameters updated successfully!');
        updateLiveLabel(isActive, document.getElementById('live-status-lbl'));
        await refreshDashboardStats();
      } else {
        alert('Failed to update live stream: ' + res.message);
      }
    } catch (err) {
      console.error(err);
      alert('Network request error committing stream controls.');
    }
  });
}

// Direct toggle change updates label instantly
const liveToggle = document.getElementById('live-active-toggle');
if (liveToggle) {
  liveToggle.addEventListener('change', (e) => {
    updateLiveLabel(e.target.checked, document.getElementById('live-status-lbl'));
  });
}

/* ==========================================================================
   5. Daily Darshan Update Modules
   ========================================================================== */
async function refreshDailyDarshanDetails() {
  const darshanImage = document.getElementById('darshan-image');
  const darshanQuote = document.getElementById('darshan-quote');
  const darshanPrasad = document.getElementById('darshan-prasad');
  const darshanLikesCount = document.getElementById('darshan-likes-count');

  try {
    const data = await API.getTodayDarshan();
    if (data && data.success && data.data) {
      if (darshanImage) darshanImage.value = data.data.imageUrl || '';
      if (darshanQuote) darshanQuote.value = data.data.quote || '';
      if (darshanPrasad) darshanPrasad.value = data.data.prasadDescription || '';
      if (darshanLikesCount) {
        darshanLikesCount.innerText = (data.data.likes || 0).toLocaleString() + ' LIKES';
      }
    }
  } catch (err) {
    console.error('Failed to load darshan details:', err);
  }
}

// Submit darshan updates
const darshanForm = document.getElementById('darshan-form');
if (darshanForm) {
  darshanForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    const imageUrl = document.getElementById('darshan-image').value;
    const quote = document.getElementById('darshan-quote').value;
    const prasadDescription = document.getElementById('darshan-prasad').value;

    try {
      const res = await API.upsertDarshan(token, { imageUrl, quote, prasadDescription });
      if (res && res.success) {
        alert('Daily Deity Darshan successfully updated and published!');
        await refreshDailyDarshanDetails();
      } else {
        alert('Failed to publish darshan: ' + res.message);
      }
    } catch (err) {
      console.error(err);
      alert('Network request error publishing deity darshan.');
    }
  });
}

/* ==========================================================================
   6. Announcements Notices Ticker CRUD
   ========================================================================== */
async function refreshAnnouncements() {
  const token = localStorage.getItem('adminToken');
  const tableBody = document.getElementById('announcements-table-body');
  const metricWidget = document.getElementById('metric-announcements');

  try {
    const data = await API.getAllAnnouncements(token);
    if (data && data.success) {
      // 1. Update metric widget
      const activeCount = data.data.filter(a => a.isActive).length;
      if (metricWidget) {
        metricWidget.innerText = activeCount.toLocaleString();
      }

      // 2. Clear & rebuild table
      if (!tableBody) return;
      tableBody.innerHTML = '';

      if (data.data.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center;">No announcements created yet.</td></tr>`;
        return;
      }

      data.data.forEach(ann => {
        const tr = document.createElement('tr');
        const dateFormatted = new Date(ann.createdAt).toLocaleDateString();
        
        tr.innerHTML = `
          <td><strong>${ann.text}</strong></td>
          <td><span class="notice-badge ${ann.priority}">${ann.priority.toUpperCase()}</span></td>
          <td>${dateFormatted}</td>
          <td>
            <label class="toggle-switch">
              <input type="checkbox" class="announce-toggle-btn" data-id="${ann._id}" ${ann.isActive ? 'checked' : ''}>
              <span class="slider"></span>
            </label>
          </td>
          <td>
            <button class="btn-crud btn-crud-delete delete-announce-btn" data-id="${ann._id}">Delete</button>
          </td>
        `;
        tableBody.appendChild(tr);
      });

      // Bind dynamic actions
      bindAnnouncementActions();
    }
  } catch (err) {
    console.error('Failed to load announcements:', err);
  }
}

function bindAnnouncementActions() {
  const token = localStorage.getItem('adminToken');

  // Toggle status
  document.querySelectorAll('.announce-toggle-btn').forEach(box => {
    box.addEventListener('change', async (e) => {
      const id = e.target.getAttribute('data-id');
      try {
        const res = await API.toggleAnnouncement(token, id);
        if (res && res.success) {
          await refreshAnnouncements();
        } else {
          alert('Failed to toggle active notice: ' + res.message);
          e.target.checked = !e.target.checked; // Reset visual
        }
      } catch (err) {
        console.error(err);
        e.target.checked = !e.target.checked;
      }
    });
  });

  // Delete Announcement
  document.querySelectorAll('.delete-announce-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      if (confirm('Delete this announcement notice from scrolling ticker registers?')) {
        const id = e.target.getAttribute('data-id');
        try {
          const res = await API.deleteAnnouncement(token, id);
          if (res && res.success) {
            await refreshAnnouncements();
            await refreshDashboardStats();
          } else {
            alert('Failed to delete announcement: ' + res.message);
          }
        } catch (err) {
          console.error(err);
        }
      }
    });
  });
}

// Add new announcement form
const announceForm = document.getElementById('announcement-form');
if (announceForm) {
  announceForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    const text = document.getElementById('announce-text').value;
    const priority = document.getElementById('announce-priority').value;

    try {
      const res = await API.createAnnouncement(token, text, priority);
      if (res && res.success) {
        document.getElementById('announce-text').value = ''; // Reset input
        await refreshAnnouncements();
        await refreshDashboardStats();
      } else {
        alert('Failed to publish notice: ' + res.message);
      }
    } catch (err) {
      console.error(err);
    }
  });
}

/* ==========================================================================
   7. Festival Events Calendar CRUD
   ========================================================================== */
async function refreshEvents() {
  const tableBody = document.getElementById('events-table-body');
  try {
    const data = await API.getEvents();
    if (data && data.success) {
      if (!tableBody) return;
      tableBody.innerHTML = '';

      if (data.data.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center;">No festival events scheduled in holy calendar.</td></tr>`;
        return;
      }

      data.data.forEach(ev => {
        const tr = document.createElement('tr');
        const dateFormatted = new Date(ev.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
        
        tr.innerHTML = `
          <td><strong>${ev.title}</strong></td>
          <td style="font-family:var(--font-alt);">${dateFormatted}</td>
          <td>${ev.location}</td>
          <td style="max-width:250px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${ev.description}</td>
          <td>
            <button class="btn-crud btn-crud-edit edit-event-btn" data-id="${ev._id}">Edit</button>
            <button class="btn-crud btn-crud-delete delete-event-btn" data-id="${ev._id}">Delete</button>
          </td>
        `;
        tableBody.appendChild(tr);
      });

      // Bind dynamic actions
      bindEventActions();
    }
  } catch (err) {
    console.error('Failed to load events:', err);
  }
}

let activeEditEventId = null;

function bindEventActions() {
  const token = localStorage.getItem('adminToken');
  const modal = document.getElementById('edit-event-modal');

  // Trigger Edit Modal
  document.querySelectorAll('.edit-event-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = e.target.getAttribute('data-id');
      activeEditEventId = id;
      
      try {
        // Fetch direct events array and find match
        const data = await API.getEvents();
        const ev = data.data.find(item => item._id === id);
        
        if (ev && modal) {
          document.getElementById('edit-event-id').value = ev._id;
          document.getElementById('edit-event-title').value = ev.title;
          
          // ISO date format for datetime-local (YYYY-MM-DDTHH:MM)
          const isoDate = new Date(ev.date);
          // Compensate for local timezone offset
          isoDate.setMinutes(isoDate.getMinutes() - isoDate.getTimezoneOffset());
          document.getElementById('edit-event-date').value = isoDate.toISOString().slice(0, 16);
          
          document.getElementById('edit-event-location').value = ev.location;
          document.getElementById('edit-event-image').value = ev.imageUrl || '';
          document.getElementById('edit-event-desc').value = ev.description;
          
          // Show Modal
          modal.style.display = 'flex';
        }
      } catch (err) {
        console.error(err);
      }
    });
  });

  // Trigger Delete Event
  document.querySelectorAll('.delete-event-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      if (confirm('Delete this holy festival calendar event completely?')) {
        const id = e.target.getAttribute('data-id');
        try {
          const res = await API.deleteEvent(token, id);
          if (res && res.success) {
            await refreshEvents();
            await refreshDashboardStats();
          } else {
            alert('Failed to delete event: ' + res.message);
          }
        } catch (err) {
          console.error(err);
        }
      }
    });
  });
}

// Add new Event scheduled
const eventForm = document.getElementById('event-form');
if (eventForm) {
  eventForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    
    const title = document.getElementById('event-title').value;
    const date = document.getElementById('event-date').value;
    const location = document.getElementById('event-location').value;
    const imageUrl = document.getElementById('event-image').value;
    const description = document.getElementById('event-desc').value;

    try {
      const res = await API.createEvent(token, { title, date, location, imageUrl, description });
      if (res && res.success) {
        eventForm.reset();
        await refreshEvents();
        await refreshDashboardStats();
        alert('Holy Festival successfully scheduled on calendar!');
      } else {
        alert('Failed to schedule event: ' + res.message);
      }
    } catch (err) {
      console.error(err);
    }
  });
}

// Close Modal actions
const closeModalBtn = document.getElementById('close-modal-btn');
const editModal = document.getElementById('edit-event-modal');
if (closeModalBtn && editModal) {
  closeModalBtn.addEventListener('click', () => {
    editModal.style.display = 'none';
  });
}

// Submit Modal changes
const editEventForm = document.getElementById('edit-event-form');
if (editEventForm && editModal) {
  editEventForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    const id = document.getElementById('edit-event-id').value;

    const title = document.getElementById('edit-event-title').value;
    const date = document.getElementById('edit-event-date').value;
    const location = document.getElementById('edit-event-location').value;
    const imageUrl = document.getElementById('edit-event-image').value;
    const description = document.getElementById('edit-event-desc').value;

    try {
      const res = await API.updateEvent(token, id, { title, date, location, imageUrl, description });
      if (res && res.success) {
        editModal.style.display = 'none';
        await refreshEvents();
        alert('Scheduled festival modified and updated successfully!');
      } else {
        alert('Failed to modify event: ' + res.message);
      }
    } catch (err) {
      console.error(err);
    }
  });
}

/* ==========================================================================
   8. Seva Volunteers Registry Management
   ========================================================================== */
async function refreshVolunteers() {
  const token = localStorage.getItem('adminToken');
  const tableBody = document.getElementById('volunteers-table-body');
  const recentTableBody = document.getElementById('overview-recent-volunteers');

  try {
    const data = await API.getVolunteers(token);
    if (data && data.success) {
      
      // 1. Hydrate main registries table
      if (tableBody) {
        tableBody.innerHTML = '';
        if (data.data.length === 0) {
          tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center;">No volunteer registries active at this time.</td></tr>`;
        } else {
          data.data.forEach(v => {
            const tr = document.createElement('tr');
            const dateFormatted = new Date(v.createdAt).toLocaleDateString();
            
            tr.innerHTML = `
              <td><strong>${v.fullName}</strong></td>
              <td style="font-family:var(--font-alt); font-size:0.8rem; line-height:1.4;">
                Email: ${v.email}<br>Phone: ${v.phone}
              </td>
              <td><span style="color:var(--primary-gold); font-weight:600;">${v.sevaInterest}</span></td>
              <td>${v.availability}</td>
              <td>${dateFormatted}</td>
              <td><span class="status-badge ${v.status}">${v.status}</span></td>
              <td style="text-align:center; display:flex; gap:6px; justify-content:center;">
                ${v.status === 'pending' ? `
                  <button class="btn-crud approve-volunteer-btn" data-id="${v._id}" style="background:#10B981; color:#000;">Approve</button>
                  <button class="btn-crud reject-volunteer-btn" data-id="${v._id}" style="background:#EF4444; color:#FFF;">Reject</button>
                ` : ''}
                <button class="btn-crud btn-crud-delete delete-volunteer-btn" data-id="${v._id}">Delete</button>
              </td>
            `;
            tableBody.appendChild(tr);
          });
        }
      }

      // 2. Hydrate recent pending table inside main "SaaS Overview" panel
      if (recentTableBody) {
        recentTableBody.innerHTML = '';
        const pendingVolunteers = data.data.filter(v => v.status === 'pending').slice(0, 5);
        
        if (pendingVolunteers.length === 0) {
          recentTableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">All registries successfully cleared!</td></tr>`;
        } else {
          pendingVolunteers.forEach(v => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
              <td><strong>${v.fullName}</strong></td>
              <td style="font-family:var(--font-alt); font-size:0.8rem;">${v.phone}</td>
              <td><span style="color:var(--primary-gold); font-weight:600;">${v.sevaInterest}</span></td>
              <td>${v.availability}</td>
              <td><span class="status-badge pending">PENDING</span></td>
            `;
            recentTableBody.appendChild(tr);
          });
        }
      }

      // Bind dynamic actions
      bindVolunteerActions();
    }
  } catch (err) {
    console.error('Failed to load volunteers:', err);
  }
}

function bindVolunteerActions() {
  const token = localStorage.getItem('adminToken');

  // Approve Volunteer
  document.querySelectorAll('.approve-volunteer-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = e.target.getAttribute('data-id');
      try {
        const res = await API.updateVolunteer(token, id, 'approved');
        if (res && res.success) {
          await refreshVolunteers();
          await refreshDashboardStats();
        } else {
          alert('Failed to approve volunteer: ' + res.message);
        }
      } catch (err) {
        console.error(err);
      }
    });
  });

  // Reject Volunteer
  document.querySelectorAll('.reject-volunteer-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = e.target.getAttribute('data-id');
      try {
        const res = await API.updateVolunteer(token, id, 'rejected');
        if (res && res.success) {
          await refreshVolunteers();
          await refreshDashboardStats();
        } else {
          alert('Failed to reject volunteer: ' + res.message);
        }
      } catch (err) {
        console.error(err);
      }
    });
  });

  // Delete Volunteer Record
  document.querySelectorAll('.delete-volunteer-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      if (confirm('Delete volunteer registration completely?')) {
        const id = e.target.getAttribute('data-id');
        try {
          const res = await API.deleteVolunteer(token, id);
          if (res && res.success) {
            await refreshVolunteers();
            await refreshDashboardStats();
          } else {
            alert('Failed to delete volunteer: ' + res.message);
          }
        } catch (err) {
          console.error(err);
        }
      }
    });
  });
}

/* ==========================================================================
   9. Donations Financial Ledger View
   ========================================================================== */
async function refreshDonations() {
  const token = localStorage.getItem('adminToken');
  const tableBody = document.getElementById('donations-table-body');

  try {
    const data = await API.getDonationLogs(token);
    if (data && data.success) {
      if (!tableBody) return;
      tableBody.innerHTML = '';

      if (data.data.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center;">No transactions logged in current fiscal cycle.</td></tr>`;
        return;
      }

      data.data.forEach(d => {
        const tr = document.createElement('tr');
        const dateFormatted = new Date(d.createdAt).toLocaleDateString([], { dateStyle: 'medium' });
        const txId = d.razorpayPaymentId || d.razorpayOrderId || 'N/A';
        
        tr.innerHTML = `
          <td style="font-family:var(--font-alt); font-size:0.8rem; font-weight:600; color:var(--primary-gold);">${txId}</td>
          <td><strong>${d.donorName}</strong></td>
          <td style="font-family:var(--font-alt); font-size:0.8rem;">${d.donorEmail || ''}</td>
          <td><span style="color:#FFF;">${d.category}</span></td>
          <td style="font-family:var(--font-alt); font-weight:600;">₹${d.amount.toLocaleString()}</td>
          <td>${dateFormatted}</td>
          <td><span class="status-badge ${d.status}">${d.status.toUpperCase()}</span></td>
        `;
        tableBody.appendChild(tr);
      });
    }
  } catch (err) {
    console.error('Failed to load donations logs:', err);
  }
}
