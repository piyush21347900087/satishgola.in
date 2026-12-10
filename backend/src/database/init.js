const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { pool, isPostgres } = require('../config/db');

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

async function initDatabase() {
  let connection;
  let closeConnection = async () => {};

  if (isPostgres) {
    console.log('Executing schema.pg.sql on PostgreSQL...');
    const pgSchema = fs.readFileSync(path.join(__dirname, 'schema.pg.sql'), 'utf8');
    await pool.rawPgQuery(pgSchema);
    connection = pool;
  } else {
    const host = process.env.DB_HOST || '127.0.0.1';
    const port = Number(process.env.DB_PORT || 3306);
    const user = process.env.DB_USER || 'root';
    const password = process.env.DB_PASSWORD || '';
    const dbName = process.env.DB_NAME || 'creative_editor_academy';
    const useSsl = process.env.DB_SSL === 'true';

    connection = await mysql.createConnection({
      host,
      port,
      user,
      password,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      multipleStatements: true,
    });
    closeConnection = () => connection.end();

    console.log('Executing schema.sql on MySQL...');
    let schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    if (dbName !== 'creative_editor_academy') {
      schemaSql = schemaSql.replace(/creative_editor_academy/g, dbName);
    }
    try {
      await connection.query(schemaSql);
      await connection.changeUser({ database: dbName });
    } catch (dbCreateErr) {
      await connection.changeUser({ database: dbName });
      const statementsOnly = schemaSql
        .replace(/CREATE DATABASE IF NOT EXISTS[^;]+;/gi, '')
        .replace(/USE\s+[^;]+;/gi, '');
      await connection.query(statementsOnly);
    }
  }

  try {

    // 1. Seed Roles
    const roles = [
      ['super_admin', 'Platform owner with full administrative and financial control'],
      ['teacher', 'Academy instructor managed by Super Admin with granular permissions'],
      ['student', 'Enrolled learner with access to purchased/free courses and certificates'],
    ];
    for (const [name, description] of roles) {
      await connection.query(
        'INSERT IGNORE INTO roles (name, description) VALUES (?, ?)',
        [name, description]
      );
    }

    // 2. Seed Super Admin from environment variables
    const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@creativeeditor.academy';
    const adminPass = process.env.SEED_ADMIN_PASSWORD || 'Admin@CEA2026!';
    const adminName = process.env.SEED_ADMIN_NAME || 'Aarav Mehta';

    const [[adminRole]] = await connection.query(
      'SELECT id FROM roles WHERE name = ?',
      ['super_admin']
    );
    const [[existingAdmin]] = await connection.query(
      'SELECT id FROM users WHERE email = ?',
      [adminEmail]
    );

    let adminId;
    if (!existingAdmin) {
      const hash = await bcrypt.hash(adminPass, 12);
      const [res] = await connection.query(
        `INSERT INTO users (role_id, full_name, email, username, phone, password_hash, status)
         VALUES (?, ?, ?, ?, ?, ?, 'active')`,
        [adminRole.id, adminName, adminEmail, 'superadmin', '+919876543210', hash]
      );
      adminId = res.insertId;
      console.log(`Super Admin created: ${adminEmail}`);
    } else {
      adminId = existingAdmin.id;
    }

    // 3. Seed 12 Portfolio Categories
    const portfolioCategories = [
      ['Instagram Reels', 'High-retention vertical edits, speed ramps, and kinetic captions'],
      ['YouTube Videos', 'Long-form storytelling, retention pacing, and documentary-style edits'],
      ['Wedding Videos', 'Emotional cinematic wedding films and highlight reels'],
      ['Cinematic Videos', 'Color-graded, atmospheric narratives shot and cut for cinema'],
      ['Commercial Advertisements', 'High-conversion brand commercials and product launch films'],
      ['Promotional Videos', 'Campaign teasers, event promos, and launch trailers'],
      ['Travel Videos', 'Rhythmic travelogues with sound design and seamless transitions'],
      ['Documentary Videos', 'Interview-driven narratives and investigative visual stories'],
      ['Motion Graphics', 'After Effects title sequences, 3D camera animation, and VFX'],
      ['Corporate Videos', 'Executive brand films, culture profiles, and keynote recaps'],
      ['Short Films', 'Narrative fiction, pacing, soundscape, and theatrical color'],
      ['Other Creative Projects', 'Experimental visual essays, music videos, and spec edits'],
    ];
    for (let i = 0; i < portfolioCategories.length; i++) {
      const [name, description] = portfolioCategories[i];
      await connection.query(
        `INSERT IGNORE INTO portfolio_categories (name, slug, description, sort_order)
         VALUES (?, ?, ?, ?)`,
        [name, slugify(name), description, i + 1]
      );
    }

    // 4. Seed 14 Course Categories
    const courseCategories = [
      ['Video Editing Basics', 'Core timeline workflows, cuts, pacing, and export mastering', 'Film'],
      ['Advanced Video Editing', 'Multi-cam, narrative rhythm, sound design, and agency pipelines', 'Sparkles'],
      ['Adobe Premiere Pro', 'Master Premiere Pro CC from ingest to broadcast delivery', 'Clapperboard'],
      ['After Effects', 'Compositing, expressions, keyframing, and 3D motion graphics', 'Wand2'],
      ['CapCut Editing', 'Fast viral mobile and desktop editing for short-form creators', 'Smartphone'],
      ['DaVinci Resolve', 'Node-based color grading, Fairlight audio, and Fusion', 'Palette'],
      ['Photoshop', 'High-CTR thumbnails, key art, and studio composite posters', 'Image'],
      ['Motion Graphics', 'Kinetic typography, HUD design, and broadcast packages', 'Layers'],
      ['Cinematic Video Editing', 'Mood, LUT creation, film emulation, and visual storytelling', 'Camera'],
      ['Instagram Reels Editing', 'Hooks, pacing, captions, and sound effects for viral reels', 'Zap'],
      ['YouTube Video Editing', 'Retention curves, B-roll systems, and creator studio pipelines', 'Youtube'],
      ['Color Grading', 'Scopes, skin tones, HDR workflows, and cinema look development', 'Sliders'],
      ['Professional Content Creation', 'Scripting, lighting, shooting, and scaling creative agencies', 'Video'],
      ['Graphic Designing', 'Visual hierarchy, brand identity, and social media design systems', 'PenTool'],
    ];
    for (let i = 0; i < courseCategories.length; i++) {
      const [name, description, icon] = courseCategories[i];
      await connection.query(
        `INSERT IGNORE INTO course_categories (name, slug, description, icon, sort_order)
         VALUES (?, ?, ?, ?, ?)`,
        [name, slugify(name), description, icon, i + 1]
      );
    }

    // 5. Seed 10 Editing Services
    const services = [
      {
        title: 'Video Editing',
        icon: 'Film',
        short: 'End-to-end narrative assembly, pacing, sound design, and master delivery.',
        desc: 'Full-service post-production for brands, creators, and production houses with frame-accurate editing and studio-grade audio mixing.',
        price: 4999,
        delivery: '3-5 Business Days',
        features: ['4K Master Delivery', 'Custom Sound Design', '2 Revision Rounds', 'Project File Archival'],
      },
      {
        title: 'Reel Editing',
        icon: 'Zap',
        short: 'Scroll-stopping vertical edits engineered for Instagram Reels & Shorts.',
        desc: 'Dynamic hooks, kinetic typography, SFX layering, and color polish tailored for maximum watch time and shares.',
        price: 1499,
        delivery: '24-48 Hours',
        features: ['9:16 Vertical Mastering', 'Animated Captions', 'Trend Audio Sync', 'Hook Optimization'],
      },
      {
        title: 'YouTube Editing',
        icon: 'Youtube',
        short: 'Retention-focused long-form editing for creators and thought leaders.',
        desc: 'Structured storytelling with B-roll motion graphics, chapter pacing, and subtle soundscapes that lift average view duration.',
        price: 5999,
        delivery: '3-4 Business Days',
        features: ['Retention Pacing', 'Motion Graphics Callouts', 'Audio Mastering', 'Multi-Platform Cutdowns'],
      },
      {
        title: 'Wedding Video Editing',
        icon: 'Heart',
        short: 'Timeless, emotional cinema films preserving every vows and celebration.',
        desc: 'Bespoke wedding trailers, highlight films, and full ceremony edits graded with warm, organic film emulation.',
        price: 18000,
        delivery: '7-10 Business Days',
        features: ['3-5 Min Highlight Film', 'Teaser Reel', 'Licensed Music Sync', '4K Color Grade'],
      },
      {
        title: 'Cinematic Editing',
        icon: 'Clapperboard',
        short: 'Theatrical storytelling, speed-ramping, and atmospheric soundscapes.',
        desc: 'High-drama commercial and passion-project cuts utilizing cinema-grade transitions, Foley layering, and filmic grading.',
        price: 9999,
        delivery: '5-7 Business Days',
        features: ['Bespoke Soundscape', 'Film Grain & Halation', 'Speed Ramp Choreography', 'DCP/ProRes Export'],
      },
      {
        title: 'Advertisement Editing',
        icon: 'Megaphone',
        short: 'High-converting performance ads and hero brand commercials.',
        desc: 'Multi-aspect ratio ad creatives built for Meta, YouTube, and OTT campaigns with punchy visual hooks.',
        price: 7500,
        delivery: '2-4 Business Days',
        features: ['3 Hook Variations', '16:9, 9:16 & 1:1 Exports', 'Product Motion Callouts', 'CTA End-Cards'],
      },
      {
        title: 'Motion Graphics',
        icon: 'Layers',
        short: 'Custom After Effects animation, logo reveals, and UI explainers.',
        desc: 'Broadcast-quality 2D/3D motion packages, kinetic titles, HUD elements, and sleek explainer animations.',
        price: 6500,
        delivery: '4-6 Business Days',
        features: ['Custom Vector Animation', 'Alpha Channel Assets', '60fps Smooth Renders', 'Source AE Package'],
      },
      {
        title: 'Color Grading',
        icon: 'Palette',
        short: 'DaVinci Resolve node-based color grading and look development.',
        desc: 'Shot matching, skin tone isolation, halation, and custom show-LUT creation for LOG/RAW footage.',
        price: 4500,
        delivery: '2-3 Business Days',
        features: ['LOG/RAW Pipeline', 'Shot-to-Shot Matching', 'Custom Show LUT', 'Rec.709 & HDR Delivery'],
      },
      {
        title: 'Thumbnail Designing',
        icon: 'Image',
        short: 'High-CTR YouTube thumbnails crafted with studio compositing.',
        desc: 'Psychology-backed visual concepts, lighting retouching, and crisp typography designed to win the click.',
        price: 999,
        delivery: '24 Hours',
        features: ['2 Concept Variants', 'Custom Lighting Composite', 'A/B Test Ready', 'PSD Source Included'],
      },
      {
        title: 'Social Media Content Creation',
        icon: 'Sparkles',
        short: 'Monthly retainer packages for consistent, luxury brand presence.',
        desc: 'Complete monthly content pipeline covering scripting direction, batch editing, reels, thumbnails, and calendar scheduling.',
        price: 29999,
        delivery: 'Monthly Retainer',
        features: ['16 Reels / Month', '4 Long-Form Videos', 'Dedicated Editor', 'Priority Turnaround'],
      },
    ];
    for (let i = 0; i < services.length; i++) {
      const s = services[i];
      await connection.query(
        `INSERT IGNORE INTO services
         (title, slug, short_description, description, icon, starting_price, delivery_time, features_json, is_featured, is_active, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)`,
        [s.title, slugify(s.title), s.short, s.desc, s.icon, s.price, s.delivery, JSON.stringify(s.features), i + 1]
      );
    }

    // 6. Seed Default Website Settings
    const defaultSettings = [
      ['site_name', 'Creative Editor Academy', 'brand'],
      ['site_tagline', 'Luxury Post-Production Studio & Film Editing Academy', 'brand'],
      ['logo_url', '', 'brand'],
      ['editor_name', 'Aarav Mehta', 'homepage'],
      ['editor_title', 'Lead Creative Video Editor & Colorist', 'homepage'],
      ['hero_badge', 'INTERNATIONAL POST-PRODUCTION STUDIO & ACADEMY', 'homepage'],
      ['hero_title', 'Crafting Cinema That Commands Attention.', 'homepage'],
      ['hero_subtitle', 'High-impact commercial video editing, theatrical color grading, and hands-on mentorship for the next generation of creative editors.', 'homepage'],
      ['hero_video_url', 'https://assets.mixkit.co/videos/preview/mixkit-video-editor-working-on-his-computer-at-night-42654-large.mp4', 'homepage'],
      ['about_heading', 'Where Frame-Accurate Craft Meets Modern Visual Storytelling.', 'homepage'],
      ['about_bio', 'With over 8 years of post-production experience across commercial campaigns, documentary cinema, and high-retention digital media, Creative Editor Academy bridges the gap between studio client work and structured mastery.', 'homepage'],
      ['stat_projects', '480+', 'homepage'],
      ['stat_students', '3,200+', 'homepage'],
      ['stat_countries', '24+', 'homepage'],
      ['stat_rating', '4.9/5', 'homepage'],
      ['contact_email', 'studio@creativeeditor.academy', 'contact'],
      ['contact_phone', '+91 98765 43210', 'contact'],
      ['whatsapp_number', '919876543210', 'contact'],
      ['studio_address', 'Studio 402, Film City Enclave, Andheri West, Mumbai, India', 'contact'],
      ['social_youtube', 'https://youtube.com', 'social'],
      ['social_instagram', 'https://instagram.com', 'social'],
      ['social_vimeo', 'https://vimeo.com', 'social'],
      ['social_linkedin', 'https://linkedin.com', 'social'],
      ['announcement_banner', 'Admissions Open: Cohort 2026 — Master Premiere Pro, After Effects & DaVinci Resolve', 'banner'],
      ['seo_title', 'Creative Editor Academy | Luxury Video Editing Studio & Online Courses', 'seo'],
      ['seo_description', 'Professional video editing portfolio, commercial post-production services, and accredited online courses in Premiere Pro, After Effects, and DaVinci Resolve.', 'seo'],
    ];

    for (const [key, val, grp] of defaultSettings) {
      await connection.query(
        `INSERT IGNORE INTO website_settings (setting_key, setting_value, setting_group, updated_by)
         VALUES (?, ?, ?, ?)`,
        [key, val, grp, adminId]
      );
    }

    // 7. Seed Portfolio Showcase Projects (only if empty)
    const [[portfolioCount]] = await connection.query('SELECT COUNT(*) AS cnt FROM portfolios');
    if (portfolioCount.cnt === 0) {
      const [pCats] = await connection.query('SELECT id, name FROM portfolio_categories');
      const catMap = Object.fromEntries(pCats.map((c) => [c.name, c.id]));

      const samplePortfolios = [
        {
          cat: 'Commercial Advertisements',
          title: 'Chronos Apex — Luxury Watch Launch Film',
          desc: 'High-contrast commercial cut featuring macro speed-ramps, bespoke Foley sound design, and warm tungsten color grading for a Swiss-inspired timepiece launch.',
          source: 'hosted',
          url: 'https://assets.mixkit.co/videos/preview/mixkit-watchmaker-working-on-a-watch-42725-large.mp4',
          thumb: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=1200&q=80',
          duration: '01:15',
          client: 'Chronos Timepieces',
          featured: 1,
          popular: 1,
        },
        {
          cat: 'Cinematic Videos',
          title: 'Neon Monsoon — Mumbai After Midnight',
          desc: 'An atmospheric 4K visual poem exploring nocturnal rhythm, rain reflections, and anamorphic halation graded in DaVinci Resolve.',
          source: 'hosted',
          url: 'https://assets.mixkit.co/videos/preview/mixkit-rain-falling-on-the-window-of-a-car-at-night-42636-large.mp4',
          thumb: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
          duration: '02:40',
          client: 'Studio Original',
          featured: 1,
          popular: 1,
        },
        {
          cat: 'Instagram Reels',
          title: 'Velocity Sneaker Drop — Kinetic Reel',
          desc: '18-second vertical powerhouse cut on beat drops with 3D camera whip transitions, rotoscoped product reveals, and crisp kinetic captions.',
          source: 'hosted',
          url: 'https://assets.mixkit.co/videos/preview/mixkit-athlete-running-on-a-track-at-night-42650-large.mp4',
          thumb: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=80',
          duration: '00:22',
          client: 'Veloce Athletics',
          featured: 1,
          popular: 1,
        },
        {
          cat: 'Travel Videos',
          title: 'Ladakh Horizon — High Altitude Odyssey',
          desc: 'Drone sweeps seamlessly matched to ground gimbal movement using sound bridges and custom Kodak 2383 film emulation.',
          source: 'hosted',
          url: 'https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-a-mountain-range-at-sunset-42641-large.mp4',
          thumb: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=80',
          duration: '03:45',
          client: 'Nomad Expeditions',
          featured: 1,
          popular: 0,
        },
        {
          cat: 'Motion Graphics',
          title: 'Vertex AI — Keynote Brand Anthem',
          desc: 'Clean geometric HUD graphics, glassmorphism UI mockups, and rhythmic kinetic typography animated in After Effects.',
          source: 'hosted',
          url: 'https://assets.mixkit.co/videos/preview/mixkit-abstract-technology-network-lines-42660-large.mp4',
          thumb: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=80',
          duration: '01:50',
          client: 'Vertex Labs',
          featured: 0,
          popular: 1,
        },
        {
          cat: 'Wedding Videos',
          title: 'Udaipur Palace — Royal Wedding Trailer',
          desc: 'Intimate vows interwoven with sweeping heritage architecture, orchestral swells, and soft golden-hour color balance.',
          source: 'hosted',
          url: 'https://assets.mixkit.co/videos/preview/mixkit-bride-and-groom-walking-together-at-sunset-42670-large.mp4',
          thumb: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80',
          duration: '04:10',
          client: 'Rohan & Ananya',
          featured: 1,
          popular: 1,
        },
      ];

      for (const p of samplePortfolios) {
        const catId = catMap[p.cat];
        if (!catId) continue;
        await connection.query(
          `INSERT INTO portfolios
           (category_id, title, slug, description, video_source, video_url, thumbnail_url, duration, client_name, project_date, tags, is_featured, is_popular, is_published, views_count, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), ?, ?, ?, 1, ?, ?)`,
          [
            catId,
            p.title,
            slugify(p.title),
            p.desc,
            p.source,
            p.url,
            p.thumb,
            p.duration,
            p.client,
            `${p.cat},4K,Color Grading`,
            p.featured,
            p.popular,
            Math.floor(Math.random() * 1800) + 450,
            adminId,
          ]
        );
      }
    }

    // 8. Seed Testimonials (only if empty)
    const [[testCount]] = await connection.query('SELECT COUNT(*) AS cnt FROM testimonials');
    if (testCount.cnt === 0) {
      const sampleTestimonials = [
        [
          'Kabir Sharma',
          'Commercial Filmmaker',
          'FrameHouse Studio',
          5,
          'Creative Editor Academy transformed my timeline speed and color grading intuition. Within three months of finishing the DaVinci Resolve track, I landed two national brand retainers.',
          'DaVinci Resolve Color Grading Mastery',
        ],
        [
          'Neha Deshmukh',
          'Lead YouTube Producer',
          'ScaleMedia India',
          5,
          'The retention frameworks taught here are unmatched. Our channel average view duration jumped from 34% to 58% using the exact B-roll and sound design pipeline.',
          'YouTube Retention & Storytelling Lab',
        ],
        [
          'Siddharth Rao',
          'Motion Designer',
          'PixelForge Agency',
          5,
          'Every assignment received detailed frame-by-frame feedback. It feels like sitting inside an international post-production suite rather than watching generic tutorials.',
          'After Effects Motion Graphics Pro',
        ],
      ];
      for (const [name, roleTitle, company, rating, quote, courseName] of sampleTestimonials) {
        await connection.query(
          `INSERT INTO testimonials (name, role_title, company, rating, quote, course_name, is_featured, is_published)
           VALUES (?, ?, ?, ?, ?, ?, 1, 1)`,
          [name, roleTitle, company, rating, quote, courseName]
        );
      }
    }

    // 9. Seed Sample Courses (only if empty — teachers can be assigned by Admin dynamically)
    const [[courseCount]] = await connection.query('SELECT COUNT(*) AS cnt FROM courses');
    if (courseCount.cnt === 0) {
      const [cCats] = await connection.query('SELECT id, name FROM course_categories');
      const cMap = Object.fromEntries(cCats.map((c) => [c.name, c.id]));

      const sampleCourses = [
        {
          cat: 'Adobe Premiere Pro',
          title: 'Premiere Pro Cinema & Commercial Editing Blueprint',
          subtitle: 'Master narrative pacing, proxy workflows, sound layering, and client-ready exports.',
          desc: 'A comprehensive production-floor curriculum taking you from raw camera cards to finished commercial films and high-retention YouTube features.',
          thumb: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1200&q=80',
          price: 4999,
          discount: 3499,
          isFree: 0,
          level: 'intermediate',
          duration: '18 Hours • 36 Lessons',
          featured: 1,
        },
        {
          cat: 'After Effects',
          title: 'After Effects Motion Graphics & Visual Effects Studio',
          subtitle: 'Build kinetic typography, 3D camera rigs, compositing, and bespoke brand packages.',
          desc: 'Learn expressions, graph editor mastery, rotoscoping, clean-plating, and broadcast-ready motion systems used by top agencies.',
          thumb: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=1200&q=80',
          price: 5999,
          discount: 4499,
          isFree: 0,
          level: 'intermediate',
          duration: '22 Hours • 42 Lessons',
          featured: 1,
        },
        {
          cat: 'DaVinci Resolve',
          title: 'DaVinci Resolve Color Grading & Film Emulation',
          subtitle: 'Node trees, vectorscopes, skin tone balance, halation, and custom show LUTs.',
          desc: 'Step inside the colorist suite and transform flat LOG/RAW camera footage into rich, theatrical imagery.',
          thumb: 'https://images.unsplash.com/photo-1536240478700-b869070f9279?auto=format&fit=crop&w=1200&q=80',
          price: 5499,
          discount: 3999,
          isFree: 0,
          level: 'advanced',
          duration: '14 Hours • 28 Lessons',
          featured: 1,
        },
        {
          cat: 'Video Editing Basics',
          title: 'Foundations of Creative Video Editing (Free Starter)',
          subtitle: 'Understand cuts, rhythm, music sync, and storytelling essentials for free.',
          desc: 'Perfect starting point for aspiring editors. Learn timeline discipline, J-cuts, L-cuts, and clean audio mixing from scratch.',
          thumb: 'https://images.unsplash.com/photo-1535016120720-40c646be5580?auto=format&fit=crop&w=1200&q=80',
          price: 0,
          discount: null,
          isFree: 1,
          level: 'beginner',
          duration: '4 Hours • 8 Lessons',
          featured: 1,
        },
      ];

      for (const c of sampleCourses) {
        const catId = cMap[c.cat];
        if (!catId) continue;
        const [cRes] = await connection.query(
          `INSERT INTO courses
           (category_id, title, slug, subtitle, description, thumbnail_url, preview_video_url, price, discount_price, is_free, skill_level, language, duration_label, completion_threshold_pct, is_featured, is_published, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'English / Hindi', ?, 100, ?, 1, ?)`,
          [
            catId,
            c.title,
            slugify(c.title),
            c.subtitle,
            c.desc,
            c.thumb,
            'https://assets.mixkit.co/videos/preview/mixkit-video-editor-working-on-his-computer-at-night-42654-large.mp4',
            c.price,
            c.discount,
            c.isFree,
            c.level,
            c.duration,
            c.featured,
            adminId,
          ]
        );
        const courseId = cRes.insertId;

        const [m1] = await connection.query(
          'INSERT INTO course_modules (course_id, title, description, sort_order) VALUES (?, ?, ?, 1)',
          [courseId, 'Module 1: Studio Architecture & Workflow Setup', 'Project structure, ingest, proxies, and color space setup.']
        );
        const [m2] = await connection.query(
          'INSERT INTO course_modules (course_id, title, description, sort_order) VALUES (?, ?, ?, 2)',
          [courseId, 'Module 2: Rhythm, Pacing & Final Delivery', 'Narrative assembly, SFX layering, and master export settings.']
        );

        await connection.query(
          `INSERT INTO lessons (course_id, module_id, title, slug, description, lesson_type, video_source, video_url, duration_seconds, is_free_preview, is_published, sort_order, created_by)
           VALUES
           (?, ?, 'Lesson 1: Folder Hierarchy & Media Ingest', 'lesson-1-folder-hierarchy', 'How professional studios organize terabytes of footage.', 'video', 'hosted', 'https://assets.mixkit.co/videos/preview/mixkit-video-editor-working-on-his-computer-at-night-42654-large.mp4', 540, 1, 1, 1, ?),
           (?, ?, 'Lesson 2: Building the Narrative Spine (A-Roll)', 'lesson-2-narrative-spine', 'Selecting takes and sculpting emotional rhythm.', 'video', 'hosted', 'https://assets.mixkit.co/videos/preview/mixkit-watchmaker-working-on-a-watch-42725-large.mp4', 720, 0, 1, 2, ?)`,
          [courseId, m1.insertId, adminId, courseId, m1.insertId, adminId]
        );
        await connection.query(
          `INSERT INTO lessons (course_id, module_id, title, slug, description, lesson_type, video_source, video_url, duration_seconds, is_free_preview, is_published, sort_order, created_by)
           VALUES
           (?, ?, 'Lesson 3: Sound Design & Risers Layering', 'lesson-3-sound-design', 'Using ambience, Foley, and sub-drops for depth.', 'video', 'hosted', 'https://assets.mixkit.co/videos/preview/mixkit-rain-falling-on-the-window-of-a-car-at-night-42636-large.mp4', 660, 0, 1, 1, ?)`,
          [courseId, m2.insertId, adminId]
        );
      }
    }

    console.log('Database initialized and seeded successfully.');
  } finally {
    await closeConnection();
  }
}

if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Database initialization failed:', err);
      process.exit(1);
    });
}

module.exports = { initDatabase };
