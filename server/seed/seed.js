/**
 * Seeds fictional sample data for evaluation:
 *   · 1 admin + 2 demo users
 *   · 6 award categories (one inactive, to demo activation management)
 *   · 5 nominations covering every status, including a minor with guardian info
 *
 * Safe to re-run: wipes users/awards/nominations first.
 * All data is FICTIONAL — this project touches no production system.
 *
 * Usage: npm run seed
 */
import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { Award } from '../src/models/Award.js';
import { Nomination } from '../src/models/Nomination.js';
import { generateNominationId } from '../src/utils/generateNominationId.js';

const awards = [
  {
    title: 'Young Innovator of the Year',
    description:
      'Honours original thinking and inventive problem-solving in builders aged 8 to 24 — prototypes, science-fair breakthroughs, apps, and machines that work.',
    eligibilityCriteria:
      'Open to ages 8–24 with a documented project, prototype or published work from 2025–2026. Self-nominations and third-party nominations are both accepted.',
    ageGroups: ['8-17', '18-24'],
    isActive: true,
  },
  {
    title: 'Creative Arts Excellence',
    description:
      'Recognises a body of work in visual art, film, music, or writing that shows a distinctive, committed voice rather than a single lucky piece.',
    eligibilityCriteria:
      'Open to ages 18 and above. Submit a portfolio or published collection and a short biography describing the work’s development.',
    ageGroups: ['18-24', '25-40', '41+'],
    isActive: true,
  },
  {
    title: 'Community Champion',
    description:
      'For the organiser who quietly changed a neighbourhood — food drives, tutoring circles, clean-up campaigns, or anything that brought people together.',
    eligibilityCriteria:
      'Open to all age groups. Nominations must describe the initiative, its duration, and the community it served.',
    ageGroups: ['8-17', '18-24', '25-40', '41+'],
    isActive: true,
  },
  {
    title: 'Technology Trailblazer',
    description:
      'Celebrates engineers and product builders whose tools changed how people work, learn, or connect — shipped, used, and relied upon.',
    eligibilityCriteria:
      'Open to ages 18 and above. The product must be publicly shipped and demonstrably in use by real people.',
    ageGroups: ['18-24', '25-40', '41+'],
    isActive: true,
  },
  {
    title: 'Educator of the Year',
    description:
      'Recognises teaching that changes what students believe they can do — in classrooms, workshops, or open courseware.',
    eligibilityCriteria:
      'Open to full-time and part-time educators of any age teaching in recognised institutions, programmes, or open platforms.',
    ageGroups: ['18-24', '25-40', '41+'],
    isActive: true,
  },
  {
    title: 'Sports Achiever',
    description:
      'For athletes whose discipline lifted a team, a district, or themselves into the record books this season.',
    eligibilityCriteria:
      'Open to ages 8–24 who represented a school, club, or district in a recognised 2025–2026 season. Guardian consent required for minors.',
    ageGroups: ['8-17', '18-24'],
    isActive: false, // demonstrates deactivation
  },
];

async function seed() {
  await mongoose.connect(env.MONGODB_URI);
  // eslint-disable-next-line no-console
  console.log('Connected to MongoDB — reseeding sample data…');

  await Promise.all([User.deleteMany({}), Award.deleteMany({}), Nomination.deleteMany({})]);

  // ── Users ─────────────────────────────────────────────────────────
  const admin = await User.create({
    name: 'Priya Menon',
    email: 'admin@ocai.example',
    password: 'Admin@123',
    role: 'admin',
  });

  const asha = await User.create({
    name: 'Asha Verma',
    email: 'asha@example.com',
    password: 'User@123',
  });

  const dev = await User.create({
    name: 'Dev Patel',
    email: 'dev@example.com',
    password: 'User@123',
  });

  // ── Awards ────────────────────────────────────────────────────────
  const createdAwards = await Award.create(
    awards.map((a) => ({
      ...a,
      slug: Award.slugify(a.title),
      createdBy: admin._id,
    })),
  );
  const byTitle = Object.fromEntries(createdAwards.map((a) => [a.slug, a]));

  // ── Nominations ───────────────────────────────────────────────────
  const nominations = [
    {
      user: asha._id,
      award: byTitle['young-innovator-of-the-year']._id,
      nominationType: 'someone',
      nomineeName: 'Meera Nair',
      ageGroup: '8-17',
      mobile: '9876543210',
      email: 'meera.nair@example.com',
      socialUrl: 'https://instagram.com/meera.makes',
      bio: 'Meera, 15, built a low-cost water-quality sensor deployed at three village wells, and published the calibration guide so other schools can replicate it.',
      guardian: {
        name: 'Ravi Nair',
        relation: 'father',
        mobile: '9812345678',
        email: 'ravi.nair@example.com',
      },
      status: 'pending',
    },
    {
      user: asha._id,
      award: byTitle['community-champion']._id,
      nominationType: 'someone',
      nomineeName: 'Farida Sheikh',
      ageGroup: '25-40',
      mobile: '9765432109',
      email: 'farida.sheikh@example.com',
      socialUrl: 'https://linkedin.com/in/faridasheikh',
      bio: 'Farida runs a weekend tutoring circle that grew from four students in her living room to ninety across two community centres, staffed by trained volunteers.',
      status: 'accepted',
      remarks: 'Verified with two volunteer references. Initiative duration and scale check out.',
      reviewedBy: admin._id,
      reviewedAt: new Date('2026-01-06T11:00:00Z'),
    },
    {
      user: dev._id,
      award: byTitle['technology-trailblazer']._id,
      nominationType: 'self',
      nomineeName: 'Dev Patel',
      ageGroup: '18-24',
      mobile: '9812312312',
      email: 'dev@example.com',
      socialUrl: 'https://github.com/devpatel',
      bio: 'Dev shipped a ride-sharing app for rural ambulance networks now used by two districts to dispatch the nearest volunteer driver in under a minute.',
      status: 'pending',
    },
    {
      user: dev._id,
      award: byTitle['creative-arts-excellence']._id,
      nominationType: 'self',
      nomineeName: 'Dev Patel',
      ageGroup: '18-24',
      mobile: '9812312312',
      email: 'dev@example.com',
      socialUrl: 'https://devpatel.art',
      bio: 'Dev photographs the vanishing signage of small-town print shops and hand-paints recreations, documented in a zine with a print run of 300 copies.',
      status: 'rejected',
      remarks: 'Portfolio strong, but the 2026 body of work is under the published-work threshold. Resubmit next cycle.',
      reviewedBy: admin._id,
      reviewedAt: new Date('2026-01-07T09:30:00Z'),
    },
    {
      user: dev._id,
      award: byTitle['educator-of-the-year']._id,
      nominationType: 'someone',
      nomineeName: 'Sunita Rao',
      ageGroup: '41+',
      mobile: '9845454545',
      email: 'sunita.rao@example.com',
      socialUrl: '',
      bio: 'Sunita has taught mathematics for twenty-two years and runs an open video channel where she re-teaches every lesson in the syllabus as a story problem.',
      status: 'pending',
    },
  ];

  await Nomination.create(
    nominations.map((n) => ({ ...n, nominationId: generateNominationId() })),
  );

  // eslint-disable-next-line no-console
  console.log('Seed complete:');
  // eslint-disable-next-line no-console
  console.log(`  users      → 3 (admin@ocai.example / Admin@123, asha@example.com & dev@example.com / User@123)`);
  // eslint-disable-next-line no-console
  console.log(`  awards     → ${createdAwards.length} (1 inactive to demo activation management)`);
  // eslint-disable-next-line no-console
  console.log('  nominations→ 5 (2 pending, 1 accepted, 1 rejected, 1 pending from Dev)');

  await mongoose.disconnect();
}

seed().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Seed failed:', err.message);
  process.exit(1);
});
