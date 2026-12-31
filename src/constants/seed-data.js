// Sample data for InterioSync (Bangladesh studio · InterioSync, Dhaka).
// Used by demo mode (in-memory) and by `npm run seed` (MongoDB).
// Amounts are in Bangladeshi Taka (৳). People, vendors and rates are examples, not real
// records. Replace the illustrations in /public/images with your photos · the file names stay the same.

import bcrypt from 'bcryptjs';
import { DEMO_PASSWORD } from './roles.js';

let _pw = null;
function pw() {
  if (!_pw) _pw = bcrypt.hashSync(DEMO_PASSWORD, 8);
  return _pw;
}

export function buildSeed() {
  const users = [
    { _id: 'u1', name: 'Owner Interiosync', email: 'owner@interiosync.app', password: pw(), role: 'owner', avatar: '/images/av-1.png' },
    { _id: 'u2', name: 'Tasnim Rahman', email: 'pm@interiosync.app', password: pw(), role: 'project_manager', avatar: '/images/av-2.png' },
    { _id: 'u3', name: 'Sabbir Hossain', email: 'sales@interiosync.app', password: pw(), role: 'sales', avatar: '/images/av-3.png' },
    { _id: 'u4', name: 'Nusrat Ema', email: 'designer@interiosync.app', password: pw(), role: 'designer', avatar: '/images/av-4.png' },
    { _id: 'u5', name: 'Rakib Hasan', email: 'visualizer@interiosync.app', password: pw(), role: 'visualizer', avatar: '/images/av-5.png' },
    { _id: 'u6', name: 'Samira Akter', email: 'procurement@interiosync.app', password: pw(), role: 'procurement', avatar: '/images/av-6.png' },
    { _id: 'u7', name: 'Jahidul Islam', email: 'site@interiosync.app', password: pw(), role: 'site_supervisor', avatar: '/images/av-7.png' },
    { _id: 'u8', name: 'Farzana Haque', email: 'accounts@interiosync.app', password: pw(), role: 'accounts', avatar: '/images/av-8.png' },
    { _id: 'u9', name: 'Mehjabin Chowdhury', email: 'hr@interiosync.app', password: pw(), role: 'hr_admin', avatar: '/images/av-9.png' },
    { _id: 'u10', name: 'Imran Sheikh', email: 'service@interiosync.app', password: pw(), role: 'service', avatar: '/images/av-10.png' },
    // External client login (Feature F) · read-only, scoped to client c1.
    { _id: 'u11', name: 'Tanvir Ahmed', email: 'client@interiosync.app', password: pw(), role: 'client', clientId: 'c1', avatar: '/images/av-c1.png' },
  ];

  const clients = [
    { _id: 'c1', name: 'Tanvir Ahmed', type: 'Residential', phone: '+880 1712-345678', email: 'tanvir.ahmed@gmail.com', location: 'Gulshan-2, Dhaka', status: 'active', notes: 'Prefers warm teak tones. Site visits on Saturdays only.', image: '/images/av-c1.png' },
    { _id: 'c2', name: 'Farhana & Rahim Chowdhury', type: 'Residential', phone: '+880 1819-445567', email: 'farhana.chowdhury@gmail.com', location: 'Bashundhara R/A, Dhaka', status: 'active', notes: 'Villa turnkey. Budget conscious, likes minimal design.', image: '/images/av-c2.png' },
    { _id: 'c3', name: 'Nexus Workspaces', type: 'Commercial', phone: '+880 2-55667788', email: 'admin@nexuswork.com.bd', location: 'Kemal Ataturk Avenue, Banani, Dhaka', status: 'active', notes: '120-seat office fit-out. Work order based billing, 15-day payment terms.', image: '/images/av-c3.png' },
    { _id: 'c4', name: 'Nusrat Jahan', type: 'Residential', phone: '+880 1913-321109', email: 'nusrat.jahan@outlook.com', location: 'Dhanmondi, Dhaka', status: 'active', notes: '2BHK refresh. Final walkthrough booked for 2 January.', image: '/images/av-c4.png' },
    { _id: 'c5', name: 'Farhan Kabir', type: 'Residential', phone: '+880 1611-552214', email: 'farhan.kabir@gmail.com', location: 'Baridhara Diplomatic Zone, Dhaka', status: 'active', notes: 'Duplex penthouse. Wants Italian marble and full home automation.', image: '/images/av-c5.png' },
    { _id: 'c6', name: 'Sunrise Café', type: 'Commercial', phone: '+880 1533-617744', email: 'ops@sunrisecafe.com.bd', location: 'Uttara Sector-7, Dhaka', status: 'active', notes: 'Outlet handed over in October. One-year after-sales cover.', image: '/images/av-c6.png' },
    { _id: 'c7', name: 'Shirin Dental Care', type: 'Commercial', phone: '+880 1715-208844', email: 'hello@shirindental.com.bd', location: 'Uttara Sector-11, Dhaka', status: 'lead', notes: 'Three-chair clinic. Needs easy-clean surfaces and a quiet waiting area.', image: '/images/av-c7.png' },
    { _id: 'c8', name: 'Arif & Lamia Hossain', type: 'Residential', phone: '+880 1841-660275', email: 'lamia.hossain@gmail.com', location: 'Mirpur DOHS, Dhaka', status: 'lead', notes: 'New flat, handover from developer in February. Site measurement booked.', image: '/images/av-c8.png' },
  ];

  // budget = approved contract value = proposal amount = BOQ total once the BOQ is approved.
  const projects = [
    { _id: 'p1', name: 'Ahmed Residence · 3BHK Interiors', client: 'c1', code: 'INT-2026-003', stage: 'construction', type: 'Residential', location: 'Gulshan-2, Dhaka', budget: 4800000, spent: 2780000, progress: 65, startDate: '2026-09-02', dueDate: '2027-02-15', coverImage: '/images/cover-living.webp', manager: 'Tasnim Rahman', description: '2,150 sft apartment: kitchen, wardrobes, false ceiling, three bathrooms, lighting and furniture.' },
    { _id: 'p3', name: 'Nexus Workspaces · Office Fit-out', client: 'c3', code: 'INT-2026-004', stage: 'procurement', type: 'Commercial', location: 'Banani, Dhaka', budget: 12000000, spent: 2900000, progress: 38, startDate: '2026-10-20', dueDate: '2027-04-10', coverImage: '/images/cover-office.webp', manager: 'Tasnim Rahman', description: '8,400 sft floor for 120 people: workstations, glass meeting rooms, conference, pantry and acoustics.' },
    { _id: 'p2', name: 'Chowdhury Villa · Turnkey Interior', client: 'c2', code: 'INT-2026-005', stage: 'design', type: 'Residential', location: 'Bashundhara R/A, Dhaka', budget: 8500000, spent: 420000, progress: 18, startDate: '2026-11-10', dueDate: '2027-06-30', coverImage: '/images/cover-villa.webp', manager: 'Tasnim Rahman', description: '4BHK villa turnkey. Concept approved, 3D renders with the client for review.' },
    { _id: 'p5', name: 'Kabir Penthouse · Luxury Interior', client: 'c5', code: 'INT-2026-006', stage: 'boq', type: 'Residential', location: 'Baridhara, Dhaka', budget: 9500000, spent: 150000, progress: 12, startDate: '2026-12-01', dueDate: '2027-08-20', coverImage: '/images/cover-penthouse.webp', manager: 'Tasnim Rahman', description: 'Duplex penthouse: Italian marble, bespoke furniture and home automation. BOQ being priced.' },
    { _id: 'p4', name: 'Nusrat Apartment · 2BHK Refresh', client: 'c4', code: 'INT-2026-002', stage: 'handover', type: 'Residential', location: 'Dhanmondi, Dhaka', budget: 2200000, spent: 1870000, progress: 92, startDate: '2026-08-05', dueDate: '2027-01-10', coverImage: '/images/cover-bedroom.webp', manager: 'Tasnim Rahman', description: 'Painting, kitchen shutters, two bathrooms, flooring, lighting and soft furnishing.' },
    { _id: 'p6', name: 'Sunrise Café · Uttara Outlet', client: 'c6', code: 'INT-2026-001', stage: 'aftersales', type: 'Commercial', location: 'Uttara, Dhaka', budget: 3000000, spent: 2540000, progress: 100, startDate: '2026-06-14', dueDate: '2026-10-29', coverImage: '/images/cover-cafe.webp', manager: 'Tasnim Rahman', description: '1,350 sft café for 54 guests. Handed over in October, now under after-sales cover.' },
    { _id: 'p7', name: 'Shirin Dental Care · Clinic Interior', client: 'c7', code: 'INT-2027-001', stage: 'proposal', type: 'Commercial', location: 'Uttara, Dhaka', budget: 3600000, spent: 0, progress: 5, startDate: '2027-01-17', dueDate: '2027-05-15', coverImage: '/images/cover-clinic.webp', manager: 'Tasnim Rahman', description: 'Three treatment rooms, reception, waiting area, sterilisation room and washrooms.' },
    { _id: 'p8', name: 'Hossain Flat · Kitchen & Living', client: 'c8', code: 'INT-2027-002', stage: 'lead', type: 'Residential', location: 'Mirpur DOHS, Dhaka', budget: 1800000, spent: 0, progress: 0, startDate: '2027-02-15', dueDate: '2027-05-31', coverImage: '/images/cover-kitchen.webp', manager: 'Tasnim Rahman', description: '1,420 sft new flat. Open kitchen, living-dining and one wardrobe wall.' },
  ];

  const proposals = [
    { _id: 'pr7', title: 'Shirin Dental · Clinic Proposal', project: 'p7', version: 'v1.1', amount: 3600000, status: 'sent', date: '2026-12-21', notes: 'Client asked for a second option on the reception desk. Follow up on 3 January.' },
    { _id: 'pr4', title: 'Kabir Penthouse · Luxury Proposal', project: 'p5', version: 'v1.2', amount: 9500000, status: 'approved', date: '2026-12-14', notes: 'Approved in principle; final BOQ to stay within this figure.' },
    { _id: 'pr2', title: 'Chowdhury Villa · Turnkey Proposal', project: 'p2', version: 'v1.0', amount: 8500000, status: 'approved', date: '2026-11-02', notes: 'Turnkey including furniture and appliances.' },
    { _id: 'pr3', title: 'Nexus Workspaces · Fit-out Proposal', project: 'p3', version: 'v3.0', amount: 12000000, status: 'approved', date: '2026-10-05', notes: 'Approved with milestone billing: 30 / 20 / 30 / 20.' },
    { _id: 'pr1', title: 'Ahmed Residence · Concept Proposal', project: 'p1', version: 'v2.1', amount: 4800000, status: 'approved', date: '2026-08-20', notes: 'Scope finalised after two revisions. Billing 30 / 30 / 25 / 15.' },
    { _id: 'pr6', title: 'Nusrat Apartment · Refresh Proposal', project: 'p4', version: 'v1.0', amount: 2200000, status: 'approved', date: '2026-07-27', notes: 'Billing 30 / 40 / 30.' },
    { _id: 'pr5', title: 'Sunrise Café · Outlet Proposal', project: 'p6', version: 'v2.0', amount: 3000000, status: 'approved', date: '2026-06-01', notes: 'Billed and paid in full.' },
  ];

  const designs = [
    { _id: 'd4', title: 'Chowdhury Villa · Electrical Plan', project: 'p2', type: '2D', image: '/images/design-2d-elevation.webp', status: 'draft', designer: 'Nusrat Ema', date: '2026-12-22', notes: 'Switch heights and AC points marked. Internal review first.' },
    { _id: 'd8', title: 'Kabir Penthouse · Master Bedroom Render', project: 'p5', type: '3D', image: '/images/design-3d-bedroom.webp', status: 'review', designer: 'Rakib Hasan', date: '2026-12-20', notes: 'Fabric headboard wall with brass trim.' },
    { _id: 'd3', title: 'Chowdhury Villa · Living Room Render', project: 'p2', type: '3D', image: '/images/design-3d-living.webp', status: 'review', designer: 'Rakib Hasan', date: '2026-12-17', notes: 'Waiting for client feedback on the ceiling design.' },
    { _id: 'd5', title: 'Nexus Office · Workstation Cluster', project: 'p3', type: '3D', image: '/images/design-3d-office.webp', status: 'approved', designer: 'Rakib Hasan', date: '2026-11-15', notes: 'Reference render for all clusters.' },
    { _id: 'd6', title: 'Nexus Office · Space Plan', project: 'p3', type: '2D', image: '/images/design-2d-plan.webp', status: 'approved', designer: 'Nusrat Ema', date: '2026-11-02', notes: '120 seats, two cabins and one conference room.' },
    { _id: 'd2', title: 'Ahmed Residence · Kitchen Render', project: 'p1', type: '3D', image: '/images/design-3d-kitchen.webp', status: 'approved', designer: 'Rakib Hasan', date: '2026-09-28', notes: 'Teak lower cabinets, off-white uppers, quartz top.' },
    { _id: 'd1', title: 'Ahmed Residence · Furniture Layout', project: 'p1', type: '2D', image: '/images/design-2d-plan.webp', status: 'approved', designer: 'Nusrat Ema', date: '2026-09-12', notes: 'Final layout signed off by client.' },
    { _id: 'd7', title: 'Nusrat Apartment · Material Moodboard', project: 'p4', type: '2D', image: '/images/design-moodboard.webp', status: 'approved', designer: 'Nusrat Ema', date: '2026-08-12', notes: 'Light oak, linen and sage.' },
    { _id: 'd9', title: 'Sunrise Café · Seating Render', project: 'p6', type: '3D', image: '/images/design-3d-cafe.webp', status: 'approved', designer: 'Rakib Hasan', date: '2026-07-06', notes: 'Window bar plus booth seating.' },
  ];

  // [project, category, item, unit, qty, rate, status]
  const boqitems = [
    ['p1', 'Kitchen', 'Kitchen cabinets, base + wall · acrylic on MR board, soft-close hinges', 'sqft', 145, 2450],
    ['p1', 'Kitchen', 'Quartz countertop with sink cut-out', 'sqft', 42, 1450],
    ['p1', 'Carpentry', 'Full-height wardrobes, three bedrooms · laminate finish', 'sqft', 285, 1650],
    ['p1', 'Carpentry', 'TV unit and feature wall · teak veneer', 'sqft', 130, 1450],
    ['p1', 'False Ceiling', 'Gypsum false ceiling with cove, all rooms', 'sqft', 1180, 185],
    ['p1', 'Lighting', 'LED profile lights and 9W spotlights', 'nos', 64, 1250],
    ['p1', 'Electrical', 'Rewiring, distribution board, switches and AC points', 'lots', 1, 340000],
    ['p1', 'Plumbing', 'Bathroom renovation · tiles, fittings and glass partition', 'nos', 3, 285000],
    ['p1', 'Flooring', 'Engineered wood flooring, bedrooms', 'sqft', 620, 520],
    ['p1', 'Painting', 'Plastic emulsion, putty and two coats', 'sqft', 6400, 38],
    ['p1', 'Furniture', 'King bed with side tables, master bedroom', 'nos', 1, 145000],
    ['p1', 'Furniture', 'Sofa set 3+2+1 with centre table', 'nos', 1, 265000],
    ['p1', 'Furniture', 'Eight-seat dining table with chairs', 'nos', 1, 185000],
    ['p1', 'Decor', 'Curtains and blinds, full flat', 'lots', 1, 165000],
    ['p1', 'Appliances', 'Kitchen hood, gas hob and built-in oven', 'lots', 1, 210000],
    ['p1', 'Supervision', 'Design, site supervision and contingency', 'lots', 1, 696200],
    ['p3', 'Furniture', 'Linear workstation 4 ft with cable tray', 'nos', 120, 21500],
    ['p3', 'Furniture', 'Ergonomic mesh chair', 'nos', 126, 9800],
    ['p3', 'Furniture', 'Conference table, 14 seats', 'nos', 1, 185000],
    ['p3', 'Civil', 'Gypsum partition with insulation', 'sqft', 4200, 165],
    ['p3', 'Civil', '10 mm tempered glass partition with doors', 'sqft', 1350, 780],
    ['p3', 'False Ceiling', 'Mineral fibre ceiling on 2x2 grid', 'sqft', 8400, 135],
    ['p3', 'Flooring', 'Carpet tile, work area', 'sqft', 6200, 195],
    ['p3', 'Lighting', 'LED panel light 2x2, 40W', 'nos', 140, 2650],
    ['p3', 'Electrical', 'Power and data cabling, DB and UPS line', 'lots', 1, 980000],
    ['p3', 'Kitchen', 'Pantry counter, storage and water point', 'lots', 1, 420000],
    ['p3', 'Painting', 'Plastic emulsion, walls', 'sqft', 11000, 32],
    ['p3', 'Decor', 'Acoustic wall panels, conference room', 'sqft', 260, 420, 'pending'],
    ['p3', 'Supervision', 'Design, site supervision and contingency', 'lots', 1, 1679000],
    ['p5', 'Flooring', 'Italian marble flooring, supply and lay', 'sqft', 2600, 1450, 'pending'],
    ['p5', 'Carpentry', 'Wardrobes · veneer with brass inlay', 'sqft', 240, 3200, 'pending'],
    ['p5', 'Decor', 'Double-height living feature wall', 'sqft', 380, 2400, 'pending'],
    ['p5', 'Electrical', 'Home automation · lights, curtains and AC', 'lots', 1, 850000, 'pending'],
    ['p4', 'Painting', 'Plastic emulsion, putty and two coats', 'sqft', 5200, 38],
    ['p4', 'Kitchen', 'Kitchen shutter replacement · laminate', 'sqft', 90, 1250],
    ['p4', 'Plumbing', 'Bathroom refresh · tiles and fittings', 'nos', 2, 215000],
    ['p4', 'Flooring', 'Laminate wood flooring', 'sqft', 780, 310],
    ['p4', 'Carpentry', 'Wardrobe refinishing and new hardware', 'sqft', 160, 1250],
    ['p4', 'False Ceiling', 'Gypsum false ceiling, living and dining', 'sqft', 540, 185],
    ['p4', 'Lighting', 'Spotlights and pendants', 'nos', 36, 1350],
    ['p4', 'Furniture', 'Sofa, rug and soft furnishing', 'lots', 1, 285000],
    ['p4', 'Furniture', 'Queen bed with side tables', 'nos', 1, 98000],
    ['p4', 'Furniture', 'Six-seat dining set', 'nos', 1, 110000],
    ['p4', 'Decor', 'Curtains, full flat', 'lots', 1, 92000],
    ['p4', 'Supervision', 'Design, site supervision and contingency', 'lots', 1, 284600],
    ['p6', 'Furniture', 'Booth seating, upholstered', 'rft', 46, 6500],
    ['p6', 'Furniture', 'Café table with chairs', 'nos', 18, 16500],
    ['p6', 'Carpentry', 'Service counter and display unit', 'lots', 1, 420000],
    ['p6', 'Lighting', 'Pendant light over tables', 'nos', 22, 4800],
    ['p6', 'Flooring', 'Matt porcelain floor tile', 'sqft', 1350, 260],
    ['p6', 'Painting', 'Exposed ceiling paint, matt black', 'sqft', 1350, 65],
    ['p6', 'Civil', 'Brick-finish feature wall', 'sqft', 480, 320],
    ['p6', 'Electrical', 'Wiring, AC and kitchen exhaust points', 'lots', 1, 560000],
    ['p6', 'Plumbing', 'Guest washroom', 'nos', 1, 190000],
    ['p6', 'Decor', 'Shopfront signage and menu boards', 'lots', 1, 145000],
    ['p6', 'Supervision', 'Design, site supervision and contingency', 'lots', 1, 391050],
  ].map(([project, category, item, unit, qty, rate, status = 'approved'], i) => ({ _id: 'b' + (i + 1), project, category, item, unit, qty, rate, status }));

  const purchaseorders = [
    { _id: 'po12', number: 'PO-2026-032', project: 'p5', vendor: 'v6', items: 'Italian marble, 2,600 sft · Statuario, sample approved', amount: 3150000, status: 'draft', date: '2026-12-24', expectedDelivery: '2027-02-10' },
    { _id: 'po11', number: 'PO-2026-031', project: 'p3', vendor: 'v4', items: 'Acoustic wall panels, 260 sft', amount: 94500, status: 'sent', date: '2026-12-10', expectedDelivery: '2027-01-05' },
    { _id: 'po10', number: 'PO-2026-029', project: 'p3', vendor: 'v7', items: 'Carpet tile, 6,200 sft', amount: 1010000, status: 'approved', date: '2026-12-02', expectedDelivery: '2027-01-20' },
    { _id: 'po9', number: 'PO-2026-027', project: 'p1', vendor: 'v3', items: 'King bed, sofa set, dining table with chairs', amount: 485000, status: 'approved', date: '2026-11-25', expectedDelivery: '2027-01-18' },
    { _id: 'po8', number: 'PO-2026-026', project: 'p3', vendor: 'v3', items: '120 workstations, 126 mesh chairs', amount: 3240000, status: 'approved', date: '2026-11-21', expectedDelivery: '2027-01-14' },
    { _id: 'po7', number: 'PO-2026-024', project: 'p3', vendor: 'v4', items: 'Mineral fibre ceiling tiles and grid, 8,400 sft', amount: 905000, status: 'delivered', date: '2026-11-09', expectedDelivery: '2026-11-28' },
    { _id: 'po6', number: 'PO-2026-021', project: 'p1', vendor: 'v7', items: 'Engineered wood flooring, 620 sft', amount: 268000, status: 'delivered', date: '2026-11-03', expectedDelivery: '2026-11-22' },
    { _id: 'po5', number: 'PO-2026-020', project: 'p1', vendor: 'v2', items: 'LED profiles, 9W spotlights, dimmers', amount: 68500, status: 'delivered', date: '2026-11-01', expectedDelivery: '2026-11-11' },
    { _id: 'po4', number: 'PO-2026-017', project: 'p1', vendor: 'v8', items: 'Tiles, basins, mixers and glass partitions for three bathrooms', amount: 412000, status: 'delivered', date: '2026-10-12', expectedDelivery: '2026-10-29' },
    { _id: 'po3', number: 'PO-2026-015', project: 'p1', vendor: 'v1', items: 'Kitchen cabinets and wardrobe sets, soft-close hardware', amount: 690000, status: 'delivered', date: '2026-10-05', expectedDelivery: '2026-11-15' },
    { _id: 'po2', number: 'PO-2026-012', project: 'p4', vendor: 'v5', items: 'Plastic emulsion, primer and putty', amount: 128500, status: 'delivered', date: '2026-08-18', expectedDelivery: '2026-08-25' },
    { _id: 'po1', number: 'PO-2026-007', project: 'p6', vendor: 'v3', items: 'Booth seating, 18 café tables with chairs', amount: 498000, status: 'delivered', date: '2026-07-20', expectedDelivery: '2026-09-10' },
  ];

  const vendors = [
    { _id: 'v1', name: 'Dhaka Modular Works', category: 'Carpentry', contactPerson: 'Abdul Karim', phone: '+880 1711-771122', email: 'karim@dhakamodular.com.bd', rating: 4.5, status: 'active' },
    { _id: 'v2', name: 'Glow Lighting BD', category: 'Lighting', contactPerson: 'Farida Yasmin', phone: '+880 1911-224556', email: 'sales@glowlightingbd.com', rating: 4.2, status: 'active' },
    { _id: 'v3', name: 'OfficeLine Furniture', category: 'Furniture', contactPerson: 'Shafiqul Alam', phone: '+880 2-55662200', email: 'shafiq@officeline.com.bd', rating: 4.7, status: 'active' },
    { _id: 'v4', name: 'AcoustiCore Solutions', category: 'Materials', contactPerson: 'Mitu Rahman', phone: '+880 1817-411233', email: 'mitu@acousticore.com.bd', rating: 4.0, status: 'active' },
    { _id: 'v5', name: 'ColourHub Paints Depot', category: 'Painting', contactPerson: 'Humayun Kabir', phone: '+880 1671-902214', email: 'humayun@colourhubbd.com', rating: 4.4, status: 'active' },
    { _id: 'v6', name: 'Marble & More Imports', category: 'Flooring', contactPerson: 'Zoya Chowdhury', phone: '+880 1755-338901', email: 'zoya@marbleandmore.com.bd', rating: 4.8, status: 'active' },
    { _id: 'v7', name: 'FloorCraft Dhaka', category: 'Flooring', contactPerson: 'Masud Parvez', phone: '+880 1722-590318', email: 'masud@floorcraft.com.bd', rating: 4.3, status: 'active' },
    { _id: 'v8', name: 'Hatirpool Tiles & Sanitary', category: 'Plumbing', contactPerson: 'Rezaul Haque', phone: '+880 1916-447205', email: 'rezaul@hatirpooltiles.com', rating: 4.1, status: 'active' },
  ];

  const sitelogs = [
    { _id: 's1', project: 'p1', date: '2026-12-28', author: 'Jahidul Islam', trade: 'Carpentry', summary: 'Wardrobe shutters aligned in master bedroom. Kitchen handles fitted.', workers: 8, issues: 'None', image: '/images/cover-living.webp' },
    { _id: 's2', project: 'p3', date: '2026-12-27', author: 'Jahidul Islam', trade: 'Civil', summary: 'Gypsum partition framing 60% done, east side.', workers: 14, image: '/images/cover-office.webp', issues: 'Client asked to shift the pantry. Revised drawing shared.' },
    { _id: 's3', project: 'p1', date: '2026-12-26', author: 'Jahidul Islam', trade: 'False Ceiling', summary: 'Living room ceiling boarded. Joints taped before primer.', workers: 6, image: '/images/design-3d-living.webp', issues: 'Cove profile short by 12 ft, due on the 30th.' },
    { _id: 's4', project: 'p3', date: '2026-12-24', author: 'Jahidul Islam', trade: 'Electrical', summary: 'Ceiling conduit finished for east wing. Data points marked.', workers: 12, issues: 'None' },
    { _id: 's5', project: 'p1', date: '2026-12-23', author: 'Jahidul Islam', trade: 'Plumbing', summary: 'Second bathroom tiled. Water line pressure-tested.', workers: 5, issues: 'None' },
    { _id: 's6', project: 'p4', date: '2026-12-21', author: 'Jahidul Islam', trade: 'Painting', summary: 'Snag round with PM: six items listed, four closed the same day.', workers: 4, issues: 'Two paint touch-ups pending.' },
  ];

  const handovers = [
    { _id: 'h1', project: 'p4', date: '2027-01-02', status: 'pending', signedBy: '', checklist: 'Deep cleaning, two paint touch-ups, appliance demo, keys and warranty folder.', notes: 'Client walkthrough at 11 am.' },
    { _id: 'h2', project: 'p6', date: '2026-10-29', status: 'completed', signedBy: 'Operations Manager, Sunrise Café', checklist: 'All items closed. One-year after-sales cover started.', notes: 'Spare tiles and paint left on site.' },
  ];

  const tickets = [
    { _id: 't1', project: 'p6', client: 'c6', category: 'Plumbing', title: 'Washroom tap dripping', priority: 'high', status: 'open', openedDate: '2026-12-27', closedDate: '', assignee: 'Imran Sheikh', notes: 'Plumber booked for 30 December, before opening.' },
    { _id: 't2', project: 'p6', client: 'c6', category: 'Lighting', title: 'Two pendant lights flickering near window seats', priority: 'medium', status: 'in_progress', openedDate: '2026-12-19', closedDate: '', assignee: 'Imran Sheikh', notes: 'LED drivers ordered, replacement on 30 December.' },
    { _id: 't3', project: 'p6', client: 'c6', category: 'Furniture', title: 'Booth seat seam opening', priority: 'low', status: 'resolved', openedDate: '2026-12-01', closedDate: '2026-12-06', assignee: 'Imran Sheikh', notes: 'Re-stitched under warranty.' },
    { _id: 't4', project: 'p6', client: 'c6', category: 'Carpentry', title: 'Entry door closer needs adjustment', priority: 'low', status: 'resolved', openedDate: '2026-11-11', closedDate: '2026-11-14', assignee: 'Imran Sheikh', notes: 'Adjusted free of charge.' },
  ];

  const invoices = [
    { _id: 'i12', number: 'INV-2026-034', project: 'p5', client: 'c5', type: 'advance', amount: 1900000, paid: 0, status: 'pending', date: '2026-12-22', dueDate: '2027-01-10' },
    { _id: 'i11', number: 'INV-2026-033', project: 'p3', client: 'c3', type: 'milestone', amount: 2400000, paid: 1200000, status: 'pending', date: '2026-12-20', dueDate: '2027-01-04' },
    { _id: 'i10', number: 'INV-2026-031', project: 'p1', client: 'c1', type: 'milestone', amount: 1200000, paid: 0, status: 'pending', date: '2026-12-15', dueDate: '2027-01-15' },
    { _id: 'i9', number: 'INV-2026-028', project: 'p4', client: 'c4', type: 'final', amount: 660000, paid: 0, status: 'overdue', date: '2026-11-30', dueDate: '2026-12-15' },
    { _id: 'i8', number: 'INV-2026-026', project: 'p2', client: 'c2', type: 'advance', amount: 1700000, paid: 1700000, status: 'paid', date: '2026-11-08', dueDate: '2026-11-23' },
    { _id: 'i7', number: 'INV-2026-024', project: 'p1', client: 'c1', type: 'milestone', amount: 1440000, paid: 1440000, status: 'paid', date: '2026-11-01', dueDate: '2026-11-16' },
    { _id: 'i6', number: 'INV-2026-022', project: 'p6', client: 'c6', type: 'final', amount: 600000, paid: 600000, status: 'paid', date: '2026-10-29', dueDate: '2026-11-13' },
    { _id: 'i5', number: 'INV-2026-021', project: 'p3', client: 'c3', type: 'advance', amount: 3600000, paid: 3600000, status: 'paid', date: '2026-10-18', dueDate: '2026-11-02' },
    { _id: 'i4', number: 'INV-2026-017', project: 'p4', client: 'c4', type: 'milestone', amount: 880000, paid: 880000, status: 'paid', date: '2026-09-28', dueDate: '2026-10-13' },
    { _id: 'i3', number: 'INV-2026-014', project: 'p1', client: 'c1', type: 'advance', amount: 1440000, paid: 1440000, status: 'paid', date: '2026-08-30', dueDate: '2026-09-14' },
    { _id: 'i2', number: 'INV-2026-011', project: 'p4', client: 'c4', type: 'advance', amount: 660000, paid: 660000, status: 'paid', date: '2026-08-02', dueDate: '2026-08-17' },
    { _id: 'i1', number: 'INV-2026-006', project: 'p6', client: 'c6', type: 'advance', amount: 2400000, paid: 2400000, status: 'paid', date: '2026-06-08', dueDate: '2026-06-23' },
  ];

  const employees = [
    { _id: 'e1', name: 'Moktubat Jaman', designation: 'Founder & CEO', dept: 'Management', email: 'owner@interiosync.app', phone: '+880 1700-100001', joinedDate: '2021-01-04', status: 'active', avatar: '/images/av-1.png' },
    { _id: 'e2', name: 'Tasnim Rahman', designation: 'Project Manager', dept: 'Execution', email: 'pm@interiosync.app', phone: '+880 1700-100002', joinedDate: '2022-03-14', status: 'active', avatar: '/images/av-2.png' },
    { _id: 'e3', name: 'Sabbir Hossain', designation: 'Sales Executive', dept: 'Sales', email: 'sales@interiosync.app', phone: '+880 1700-100003', joinedDate: '2023-06-05', status: 'active', avatar: '/images/av-3.png' },
    { _id: 'e4', name: 'Nusrat Ema', designation: 'Senior Interior Designer', dept: 'Design', email: 'designer@interiosync.app', phone: '+880 1700-100004', joinedDate: '2022-08-01', status: 'active', avatar: '/images/av-4.png' },
    { _id: 'e5', name: 'Rakib Hasan', designation: '3D Visualizer', dept: 'Visualization', email: 'visualizer@interiosync.app', phone: '+880 1700-100005', joinedDate: '2023-01-16', status: 'active', avatar: '/images/av-5.png' },
    { _id: 'e6', name: 'Samira Akter', designation: 'Procurement Manager', dept: 'Procurement', email: 'procurement@interiosync.app', phone: '+880 1700-100006', joinedDate: '2022-11-21', status: 'active', avatar: '/images/av-6.png' },
    { _id: 'e7', name: 'Jahidul Islam', designation: 'Site Supervisor', dept: 'Execution', email: 'site@interiosync.app', phone: '+880 1700-100007', joinedDate: '2021-09-13', status: 'active', avatar: '/images/av-7.png' },
    { _id: 'e8', name: 'Farzana Haque', designation: 'Accounts Manager', dept: 'Finance', email: 'accounts@interiosync.app', phone: '+880 1700-100008', joinedDate: '2022-05-09', status: 'active', avatar: '/images/av-8.png' },
    { _id: 'e9', name: 'Mehjabin Chowdhury', designation: 'HR & Admin Executive', dept: 'HR', email: 'hr@interiosync.app', phone: '+880 1700-100009', joinedDate: '2023-04-03', status: 'active', avatar: '/images/av-9.png' },
    { _id: 'e10', name: 'Imran Sheikh', designation: 'After-sales Coordinator', dept: 'Service', email: 'service@interiosync.app', phone: '+880 1700-100010', joinedDate: '2023-09-18', status: 'active', avatar: '/images/av-10.png' },
    { _id: 'e11', name: 'Rima Akter', designation: 'Junior Designer', dept: 'Design', email: 'rima@interiosync.app', phone: '+880 1700-100011', joinedDate: '2024-07-01', status: 'on_leave', avatar: '/images/av-11.png' },
    { _id: 'e12', name: 'Kamrul Hasan', designation: 'Site Engineer', dept: 'Execution', email: 'kamrul@interiosync.app', phone: '+880 1700-100012', joinedDate: '2024-02-19', status: 'active', avatar: '/images/av-12.png' },
    { _id: 'e13', name: 'Dola Mondol', designation: 'Sales Trainee', dept: 'Sales', email: 'dola@interiosync.app', phone: '+880 1700-100013', joinedDate: '2025-06-09', status: 'active', avatar: '/images/av-13.png' },
  ];

  const resources = [
    { _id: 'r1', title: 'Ahmed site photos · ceiling and wardrobes', type: 'photo', url: '/images/cover-living.webp', sharedBy: 'Jahidul Islam', project: 'p1', tags: 'photos, progress', date: '2026-12-28' },
    { _id: 'r2', title: 'Nexus Banani photos · partition framing', type: 'photo', url: '/images/cover-office.webp', sharedBy: 'Jahidul Islam', project: 'p3', tags: 'photos, progress', date: '2026-12-27' },
    { _id: 'r3', title: 'Approved vendor list with rates', type: 'file', url: '', sharedBy: 'Samira Akter', project: '', tags: 'vendors, rates', date: '2026-12-01' },
    { _id: 'r4', title: 'Material library · laminates and veneers', type: 'link', url: 'https://example.com/material-library', sharedBy: 'Nusrat Ema', project: '', tags: 'materials, design', date: '2026-11-18' },
    { _id: 'r5', title: 'Standard BOQ rate card · residential, Dhaka', type: 'file', url: '', sharedBy: 'Tasnim Rahman', project: '', tags: 'boq, rates', date: '2026-09-20' },
    { _id: 'r6', title: 'Proposal template with cover page', type: 'file', url: '', sharedBy: 'Mehjabin Chowdhury', project: '', tags: 'branding, template', date: '2026-09-06' },
    { _id: 'r7', title: 'Handover checklist', type: 'note', url: '', sharedBy: 'Tasnim Rahman', project: '', tags: 'handover, process', date: '2026-08-11' },
    { _id: 'r8', title: '3D render settings · studio standard', type: 'note', url: '', sharedBy: 'Rakib Hasan', project: '', tags: '3d, standards', date: '2026-07-30' },
  ];

  // Project tasks (Feature B). Dates are anchored to the seed timeline
  // (latest site log 2026-12-28; "today" for the demo is 2026-12-31):
  // tk1/tk2 are overdue, tk3 is due today.
  const tasks = [
    { _id: 'tk1', title: 'Confirm cove profile delivery and close living-room ceiling', projectId: 'p1', assignee: 'u7', dueDate: '2026-12-30', status: 'in_progress', priority: 'high', createdBy: 'u2', createdAt: '2026-12-26T09:00:00.000Z', notes: 'Profile was 12 ft short on the 26th.' },
    { _id: 'tk2', title: 'Collect signed pantry revision drawing from client', projectId: 'p3', assignee: 'u2', dueDate: '2026-12-29', status: 'pending', priority: 'high', createdBy: 'u1', createdAt: '2026-12-27T09:00:00.000Z', notes: 'Partition framing is waiting on this.' },
    { _id: 'tk3', title: 'Photograph wardrobe alignment for client update', projectId: 'p1', assignee: 'u7', dueDate: '2026-12-31', status: 'pending', priority: 'medium', createdBy: 'u2', createdAt: '2026-12-28T09:00:00.000Z', notes: '' },
    { _id: 'tk4', title: 'Finalise acoustic panel colour with Nexus admin', projectId: 'p3', assignee: 'u6', dueDate: '2027-01-03', status: 'pending', priority: 'medium', createdBy: 'u2', createdAt: '2026-12-28T10:00:00.000Z', notes: 'PO-2026-031 expected 5 January.' },
    { _id: 'tk5', title: 'Prepare handover snag list for walkthrough', projectId: 'p4', assignee: 'u7', dueDate: '2027-01-02', status: 'in_progress', priority: 'high', createdBy: 'u2', createdAt: '2026-12-21T09:00:00.000Z', notes: 'Two paint touch-ups still open.' },
    { _id: 'tk6', title: 'Send revised living-room render notes to designer', projectId: 'p2', assignee: 'u4', dueDate: '2027-01-05', status: 'pending', priority: 'medium', createdBy: 'u2', createdAt: '2026-12-22T09:00:00.000Z', notes: 'Ceiling feedback from client review.' },
    { _id: 'tk7', title: 'Verify marble sample batch against approved shade', projectId: 'p5', assignee: 'u6', dueDate: '2027-01-08', status: 'pending', priority: 'low', createdBy: 'u2', createdAt: '2026-12-24T09:00:00.000Z', notes: '' },
    { _id: 'tk8', title: 'Book plumber visit for café washroom tap', projectId: 'p6', assignee: 'u10', dueDate: '2026-12-30', status: 'done', priority: 'high', createdBy: 'u2', createdAt: '2026-12-27T09:00:00.000Z', notes: 'Visit completed before opening.' },
    { _id: 'tk9', title: 'Update BOQ supervision line after vendor quotes', projectId: 'p5', assignee: 'u8', dueDate: '2027-01-12', status: 'pending', priority: 'low', createdBy: 'u2', createdAt: '2026-12-20T09:00:00.000Z', notes: '' },
    { _id: 'tk11', title: 'Approve revised pantry drawing before client sign-off', projectId: 'p3', assignee: 'u1', dueDate: '2027-01-03', status: 'pending', priority: 'high', createdBy: 'u2', createdAt: '2026-12-28T11:00:00.000Z', notes: 'Nexus partition framing is waiting on this.' },
    { _id: 'tk12', title: 'Review overdue final invoice and confirm follow-up call', projectId: 'p4', assignee: 'u1', dueDate: '2027-01-02', status: 'in_progress', priority: 'medium', createdBy: 'u8', createdAt: '2026-12-27T11:00:00.000Z', notes: 'Walkthrough is on 2 January.' },
    { _id: 'tk10', title: 'Measure kitchen shutter hinges for replacement set', projectId: 'p4', assignee: 'u7', dueDate: '2027-01-04', status: 'pending', priority: 'medium', createdBy: 'u2', createdAt: '2026-12-23T09:00:00.000Z', notes: '' },
  ];

  // Demo messages so Messages is not empty on first sign-in. Staff only
  // (client role never participates). seenBy includes the sender and, for
  // settled threads, the other participants; a couple are left unseen by
  // the owner so unread badges show in the demo.
  const messages = [
    { _id: 'msg_seed_01', from: 'u2', kind: 'dm', to: 'u1', text: 'Ahmed Residence wardrobes are aligned and kitchen handles are fitted. Site photos are in today\'s log.', seenBy: ['u2', 'u1'], edits: [], at: '2026-12-28T10:15:00.000Z' },
    { _id: 'msg_seed_02', from: 'u1', kind: 'dm', to: 'u2', text: 'Great. Please keep the cove profile delivery on track · ceiling closing is on the critical path.', seenBy: ['u1', 'u2'], edits: [], at: '2026-12-28T10:22:00.000Z' },
    { _id: 'msg_seed_03', from: 'u2', kind: 'dm', to: 'u1', text: 'Nexus asked to shift the pantry. I have shared the revised drawing and need your approval before client sign-off.', seenBy: ['u2'], edits: [], at: '2026-12-28T11:05:00.000Z' },
    { _id: 'msg_seed_04', from: 'u7', kind: 'dm', to: 'u2', text: 'Partition framing at Nexus is 60% done. East side should finish tomorrow if the drawing is approved.', seenBy: ['u7', 'u2'], edits: [], at: '2026-12-27T16:40:00.000Z' },
    { _id: 'msg_seed_05', from: 'u2', kind: 'dm', to: 'u7', text: 'Thanks. Please photograph the wardrobe alignment at Ahmed Residence for the client update.', seenBy: ['u2', 'u7'], edits: [], at: '2026-12-28T09:05:00.000Z' },
    { _id: 'msg_seed_06', from: 'u4', kind: 'dm', to: 'u2', text: 'Chowdhury Villa living-room render is ready for review. Ceiling feedback is the only open point.', seenBy: ['u4', 'u2'], edits: [], at: '2026-12-22T12:30:00.000Z' },
    { _id: 'msg_seed_07', from: 'u8', kind: 'dm', to: 'u1', text: 'The Nusrat Apartment final invoice is overdue. I suggest a follow-up call before the 2 January walkthrough.', seenBy: ['u8'], edits: [], at: '2026-12-27T11:10:00.000Z' },
    { _id: 'msg_seed_08', from: 'u2', kind: 'room', to: 'studio', text: 'Morning everyone · site logs and photos from Ahmed Residence and Nexus are updated. Please check your tasks for this week.', seenBy: ['u2', 'u1', 'u4', 'u7'], edits: [], at: '2026-12-29T03:00:00.000Z' },
    { _id: 'msg_seed_09', from: 'u7', kind: 'room', to: 'delivery', text: 'Cove profile was 12 ft short at Ahmed Residence. Replacement is due on the 30th; ceiling work continues in the bedrooms meanwhile.', seenBy: ['u7', 'u2', 'u6'], edits: [], at: '2026-12-26T15:20:00.000Z' },
    { _id: 'msg_seed_10', from: 'u6', kind: 'room', to: 'delivery', text: 'Acoustic panels for Nexus are on PO-2026-031, expected 5 January. Colour confirmation is pending with their admin.', seenBy: ['u6', 'u2'], edits: [], at: '2026-12-28T08:45:00.000Z' },
    { _id: 'msg_seed_11', from: 'u5', kind: 'room', to: 'design-sales', text: 'Kabir Penthouse master-bedroom render is in review. Brass trim detail is on the headboard wall.', seenBy: ['u5', 'u4', 'u2'], edits: [], at: '2026-12-20T13:15:00.000Z' },
    { _id: 'msg_seed_12', from: 'u8', kind: 'room', to: 'finance', text: 'Milestone invoice for Nexus is part-paid. Balance is due 4 January; Ahmed Residence milestone follows on the 15th.', seenBy: ['u8', 'u2', 'u1'], edits: [], at: '2026-12-28T07:30:00.000Z' },
  ];


  return { users, clients, projects, proposals, designs, boqitems, purchaseorders, vendors, sitelogs, handovers, tickets, invoices, employees, resources, tasks, messages };
}
