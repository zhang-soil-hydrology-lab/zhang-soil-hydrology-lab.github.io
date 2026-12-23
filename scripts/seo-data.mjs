// Single source of truth for site-wide SEO and analytics settings.
// Used by scripts/seo-postprocess.mjs (build) and scripts/validate-site.mjs (checks).
// Page titles and descriptions are browser/search metadata only; visible headings are not affected.

export const SITE_URL = (process.env.SITE_URL || 'https://zhang-soil-hydrology-lab.github.io').replace(/\/$/, '');
export const SITE_NAME = 'Zhang Soil Hydrology Lab';
export const GA_ID = 'G-1ST1PR6E9T';
// Set to false to ship the site without any analytics code or consent interface.
export const ANALYTICS_ENABLED = true;
export const GSC_TAG = '<meta name="google-site-verification" content="g6XOGgj7NAbS36o--QHTszH9q9zVr5L5pbueorhJhvs" />';

export const SOCIAL_IMAGE = { path: '/social/zhang-soil-hydrology-lab-social.jpg', width: 1200, height: 630, type: 'image/jpeg',
  alt: 'Illustration of a forested watershed showing the tree canopy, a stream, the soil profile with roots, and groundwater in fractured bedrock.' };
export const LOGO_PATH = '/home-assets/root-x.webp';

// key = source file, path = public URL path (canonical URL = SITE_URL + path, GitHub Pages trailing-slash form)
export const PAGES = [
  { key: 'home', file: 'index.html', path: '/', label: 'Home', type: 'WebPage',
    title: 'Zhang Soil Hydrology Lab | University of Tennessee, Knoxville',
    description: 'Led by Xi Zhang at the University of Tennessee, Knoxville, our lab studies how soil physics, hydrology, and biogeochemistry shape ecosystem resilience.',
    sources: ['Home_V3/web/index.html', 'news.md'] },
  { key: 'research', file: 'research/index.html', path: '/research/', label: 'Research', type: 'WebPage',
    title: 'Soil Physics, Hydrology and Ecohydrology | Zhang Lab',
    description: 'Explore how soil structure, subsurface water flow and biogeochemical processes interact to shape ecosystem function and resilience from pores to landscapes.',
    sources: ['research.md'] },
  { key: 'people', file: 'people/index.html', path: '/people/', label: 'People', type: 'CollectionPage',
    title: 'Xi Zhang, Assistant Professor, and Lab Members | Zhang Lab',
    description: 'Meet Xi Zhang, Assistant Professor of soil physics and hydrology at the University of Tennessee, Knoxville, and the lab\'s students and alumni.',
    sources: ['people.md'] },
  { key: 'publications', file: 'publications/index.html', path: '/publications/', label: 'Publications', type: 'CollectionPage',
    title: 'Xi Zhang Soil Physics and Hydrology Publications | Zhang Lab',
    description: 'Peer-reviewed articles, book chapters and outreach publications by Xi Zhang and collaborators on soil physics, hydrology, soil structure and water transport.',
    sources: ['publications.md'] },
  { key: 'teaching', file: 'teaching/index.html', path: '/teaching/', label: 'Teaching', type: 'CollectionPage',
    title: 'Soil Physics and Contaminant Transport Courses | Xi Zhang',
    description: 'Courses taught by Xi Zhang at the University of Tennessee, Knoxville, including Environmental Soil Physics and Environmental Contaminant Fate and Transport.',
    sources: ['teaching.md'] },
  { key: 'news', file: 'news/index.html', path: '/news/', label: 'News', type: 'CollectionPage',
    title: 'Zhang Soil Hydrology Lab News | Grants and Collaborations',
    description: 'Research grants, collaborations, academic activities and new members of the Zhang Soil Hydrology Lab at the University of Tennessee, Knoxville.',
    sources: ['news.md'] },
  { key: 'join-us', file: 'join-us/index.html', path: '/join-us/', label: 'Join Us', type: 'WebPage',
    title: 'Graduate Research in Soil Physics and Hydrology | Zhang Lab',
    description: 'Students interested in graduate research in soil physics, hydrology and ecohydrology are invited to contact Xi Zhang at the University of Tennessee, Knoxville.',
    sources: ['join-us.md'] },
];

export const PERSON = {
  name: 'Xi Zhang', jobTitle: 'Assistant Professor',
  profile: 'https://utia.tennessee.edu/person/?id=208141',
  scholar: 'https://scholar.google.com/citations?user=1rKZI8UAAAAJ&hl=en',
  x: 'https://x.com/xizhang_soil',
};
export const EXPERTISE = ['Environmental Soil Physics', 'Soil Hydrology', 'Soil Structure Dynamics', 'Vadose Zone Hydrology', 'Ecohydrology', 'Biogeochemistry', 'Environmental Sensing', 'Process-Based Modeling', 'Ecosystem Resilience'];
export const DEPARTMENT = 'Department of Biosystems Engineering and Soil Science';
export const UNIVERSITY = { name: 'University of Tennessee, Knoxville', url: 'https://www.utk.edu/' };

export const url = (p) => SITE_URL + p;
