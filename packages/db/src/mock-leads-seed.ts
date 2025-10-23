import { db } from './client';
import { companies, contacts, clients, users, pipelines, pipelineStages, deals } from './schema/index';

// Mock data voor Nederlandse tech bedrijven en leads
const mockCompaniesData = [
  {
    name: 'Adyen N.V.',
    domain: 'adyen.com',
    size: 2500,
    industry: 'Fintech',
    subIndustry: 'Payment Processing',
    location: 'Amsterdam, Nederland',
    linkedinUrl: 'https://linkedin.com/company/adyen',
    websiteUrl: 'https://adyen.com',
    companySummary: 'Global payment technology platform enabling businesses to accept payments anywhere.',
    shortSummary: 'Leading payment platform',
    keywords: ['payments', 'fintech', 'e-commerce', 'global', 'technology']
  },
  {
    name: 'Booking.com',
    domain: 'booking.com',
    size: 15000,
    industry: 'Technology',
    subIndustry: 'Travel & Hospitality',
    location: 'Amsterdam, Nederland',
    linkedinUrl: 'https://linkedin.com/company/booking-com',
    websiteUrl: 'https://booking.com',
    companySummary: 'World\'s leading digital travel platform connecting travelers with accommodations.',
    shortSummary: 'Global travel platform',
    keywords: ['travel', 'booking', 'hospitality', 'platform', 'global']
  },
  {
    name: 'Mollie B.V.',
    domain: 'mollie.com',
    size: 600,
    industry: 'Fintech',
    subIndustry: 'Payment Processing',
    location: 'Amsterdam, Nederland',
    linkedinUrl: 'https://linkedin.com/company/mollie',
    websiteUrl: 'https://mollie.com',
    companySummary: 'European payment service provider making payments better for everyone.',
    shortSummary: 'European payment provider',
    keywords: ['payments', 'fintech', 'europe', 'e-commerce', 'simple']
  },
  {
    name: 'Elastic N.V.',
    domain: 'elastic.co',
    size: 3000,
    industry: 'Technology',
    subIndustry: 'Enterprise Software',
    location: 'Amsterdam, Nederland',
    linkedinUrl: 'https://linkedin.com/company/elastic-co',
    websiteUrl: 'https://elastic.co',
    companySummary: 'Search company building self-managed and SaaS offerings for search, logging, and analytics.',
    shortSummary: 'Search and analytics platform',
    keywords: ['search', 'analytics', 'elasticsearch', 'data', 'enterprise']
  },
  {
    name: 'MessageBird',
    domain: 'messagebird.com',
    size: 800,
    industry: 'Technology',
    subIndustry: 'Communications Platform',
    location: 'Amsterdam, Nederland',
    linkedinUrl: 'https://linkedin.com/company/messagebird',
    websiteUrl: 'https://messagebird.com',
    companySummary: 'Cloud communications platform connecting businesses with their global customers.',
    shortSummary: 'Cloud communications platform',
    keywords: ['communications', 'messaging', 'cloud', 'api', 'global']
  },
  {
    name: 'Bunq B.V.',
    domain: 'bunq.com',
    size: 400,
    industry: 'Fintech',
    subIndustry: 'Digital Banking',
    location: 'Amsterdam, Nederland',
    linkedinUrl: 'https://linkedin.com/company/bunq',
    websiteUrl: 'https://bunq.com',
    companySummary: 'Digital bank built to make life easier with innovative mobile banking solutions.',
    shortSummary: 'Digital mobile bank',
    keywords: ['banking', 'mobile', 'fintech', 'digital', 'innovation']
  },
  {
    name: 'Exact Software',
    domain: 'exact.com',
    size: 2000,
    industry: 'Technology',
    subIndustry: 'Business Software',
    location: 'Delft, Nederland',
    linkedinUrl: 'https://linkedin.com/company/exact',
    websiteUrl: 'https://exact.com',
    companySummary: 'Cloud business software for accounting, ERP, and CRM solutions for SMEs.',
    shortSummary: 'Business software solutions',
    keywords: ['erp', 'accounting', 'crm', 'business software', 'cloud']
  },
  {
    name: 'TomTom N.V.',
    domain: 'tomtom.com',
    size: 4500,
    industry: 'Technology',
    subIndustry: 'Navigation & Location',
    location: 'Amsterdam, Nederland',
    linkedinUrl: 'https://linkedin.com/company/tomtom',
    websiteUrl: 'https://tomtom.com',
    companySummary: 'Location technology company providing maps, navigation, and location-based services.',
    shortSummary: 'Location technology company',
    keywords: ['navigation', 'maps', 'location', 'automotive', 'gps']
  },
  {
    name: 'Takeaway.com',
    domain: 'takeaway.com',
    size: 1200,
    industry: 'Technology',
    subIndustry: 'Food Delivery',
    location: 'Amsterdam, Nederland',
    linkedinUrl: 'https://linkedin.com/company/takeaway-com',
    websiteUrl: 'https://takeaway.com',
    companySummary: 'Leading online food delivery marketplace connecting consumers with restaurants.',
    shortSummary: 'Food delivery platform',
    keywords: ['food delivery', 'marketplace', 'restaurants', 'mobile', 'logistics']
  },
  {
    name: 'Coolblue B.V.',
    domain: 'coolblue.nl',
    size: 6000,
    industry: 'E-commerce',
    subIndustry: 'Consumer Electronics',
    location: 'Rotterdam, Nederland',
    linkedinUrl: 'https://linkedin.com/company/coolblue',
    websiteUrl: 'https://coolblue.nl',
    companySummary: 'Online retailer specializing in consumer electronics with exceptional customer service.',
    shortSummary: 'Electronics e-commerce',
    keywords: ['e-commerce', 'electronics', 'retail', 'customer service', 'online']
  }
];

const mockContactsData = [
  // Adyen contacts
  { firstName: 'Pieter', lastName: 'van der Does', jobTitle: 'CEO', functionGroup: 'Management', email: 'pieter.vanderdoes@adyen.com', linkedinUrl: 'https://linkedin.com/in/pietervanderdoes', phone: '+31 20 123 4567' },
  { firstName: 'Ingo', lastName: 'Uytdehaage', jobTitle: 'CFO', functionGroup: 'Finance', email: 'ingo.uytdehaage@adyen.com', linkedinUrl: 'https://linkedin.com/in/ingouytdehaage', phone: '+31 20 123 4568' },
  { firstName: 'Alexander', lastName: 'Matthey', jobTitle: 'CTO', functionGroup: 'Technology', email: 'alexander.matthey@adyen.com', linkedinUrl: 'https://linkedin.com/in/alexandermatthey' },
  
  // Booking.com contacts
  { firstName: 'Glenn', lastName: 'Fogel', jobTitle: 'CEO', functionGroup: 'Management', email: 'glenn.fogel@booking.com', linkedinUrl: 'https://linkedin.com/in/glennfogel', phone: '+31 20 234 5678' },
  { firstName: 'Arjan', lastName: 'Dijk', jobTitle: 'CMO', functionGroup: 'Marketing', email: 'arjan.dijk@booking.com', linkedinUrl: 'https://linkedin.com/in/arjandijk' },
  { firstName: 'Pepijn', lastName: 'Rijvers', jobTitle: 'CTO', functionGroup: 'Technology', email: 'pepijn.rijvers@booking.com', linkedinUrl: 'https://linkedin.com/in/pepijnrijvers' },
  
  // Mollie contacts
  { firstName: 'Shane', lastName: 'Happach', jobTitle: 'CEO', functionGroup: 'Management', email: 'shane.happach@mollie.com', linkedinUrl: 'https://linkedin.com/in/shanehappach', phone: '+31 20 345 6789' },
  { firstName: 'Koen', lastName: 'Köppen', jobTitle: 'CTO', functionGroup: 'Technology', email: 'koen.koppen@mollie.com', linkedinUrl: 'https://linkedin.com/in/koenkoppen' },
  
  // Elastic contacts
  { firstName: 'Ash', lastName: 'Kulkarni', jobTitle: 'CEO', functionGroup: 'Management', email: 'ash.kulkarni@elastic.co', linkedinUrl: 'https://linkedin.com/in/ashkulkarni', phone: '+31 20 456 7890' },
  { firstName: 'Steve', lastName: 'Kearns', jobTitle: 'CFO', functionGroup: 'Finance', email: 'steve.kearns@elastic.co', linkedinUrl: 'https://linkedin.com/in/stevekearns' },
  
  // MessageBird contacts
  { firstName: 'Robert', lastName: 'Vis', jobTitle: 'CEO', functionGroup: 'Management', email: 'robert.vis@messagebird.com', linkedinUrl: 'https://linkedin.com/in/robertvis', phone: '+31 20 567 8901' },
  { firstName: 'Casper', lastName: 'Brinkman', jobTitle: 'CTO', functionGroup: 'Technology', email: 'casper.brinkman@messagebird.com', linkedinUrl: 'https://linkedin.com/in/casperbrinkman' },
  
  // Bunq contacts
  { firstName: 'Ali', lastName: 'Niknam', jobTitle: 'CEO', functionGroup: 'Management', email: 'ali.niknam@bunq.com', linkedinUrl: 'https://linkedin.com/in/aliniknam', phone: '+31 20 678 9012' },
  { firstName: 'Robbert', lastName: 'Klarenbeek', jobTitle: 'CTO', functionGroup: 'Technology', email: 'robbert.klarenbeek@bunq.com', linkedinUrl: 'https://linkedin.com/in/robbertklarenbeek' },
  
  // Exact Software contacts
  { firstName: 'Mark', lastName: 'Ven', jobTitle: 'CEO', functionGroup: 'Management', email: 'mark.ven@exact.com', linkedinUrl: 'https://linkedin.com/in/markven', phone: '+31 15 789 0123' },
  { firstName: 'Edwin', lastName: 'Blaauw', jobTitle: 'CTO', functionGroup: 'Technology', email: 'edwin.blaauw@exact.com', linkedinUrl: 'https://linkedin.com/in/edwinblaauw' },
  
  // TomTom contacts
  { firstName: 'Harold', lastName: 'Goddijn', jobTitle: 'CEO', functionGroup: 'Management', email: 'harold.goddijn@tomtom.com', linkedinUrl: 'https://linkedin.com/in/haroldgoddijn', phone: '+31 20 890 1234' },
  { firstName: 'Taco', lastName: 'Titulaer', jobTitle: 'CFO', functionGroup: 'Finance', email: 'taco.titulaer@tomtom.com', linkedinUrl: 'https://linkedin.com/in/tacotitulaer' },
  
  // Takeaway.com contacts
  { firstName: 'Matt', lastName: 'Maloney', jobTitle: 'CEO', functionGroup: 'Management', email: 'matt.maloney@takeaway.com', linkedinUrl: 'https://linkedin.com/in/mattmaloney', phone: '+31 20 901 2345' },
  { firstName: 'Joerg', lastName: 'Gerbig', jobTitle: 'COO', functionGroup: 'Operations', email: 'joerg.gerbig@takeaway.com', linkedinUrl: 'https://linkedin.com/in/joerggerbig' },
  
  // Coolblue contacts
  { firstName: 'Pieter', lastName: 'Zwart', jobTitle: 'CEO', functionGroup: 'Management', email: 'pieter.zwart@coolblue.nl', linkedinUrl: 'https://linkedin.com/in/pieterzwart', phone: '+31 10 012 3456' },
  { firstName: 'Paul', lastName: 'de Jong', jobTitle: 'CTO', functionGroup: 'Technology', email: 'paul.dejong@coolblue.nl', linkedinUrl: 'https://linkedin.com/in/pauldejong' },
];

// Mock deals data om realistische pipeline te vullen
const mockDealsData = [
  // High value deals
  { title: 'Enterprise CRM Implementation Adyen', value: '125000', probability: '80', expectedCloseDate: new Date('2025-01-15'), nextStep: 'Final contract negotiation', labels: ['enterprise', 'high-priority'] },
  { title: 'Payment Gateway Integration Booking.com', value: '85000', probability: '90', expectedCloseDate: new Date('2024-12-20'), nextStep: 'Technical implementation planning', labels: ['integration', 'fintech'] },
  { title: 'Marketing Automation Platform Mollie', value: '67000', probability: '70', expectedCloseDate: new Date('2025-02-01'), nextStep: 'Demo presentation scheduled', labels: ['marketing', 'automation'] },
  
  // Medium value deals
  { title: 'Customer Support Platform Elastic', value: '45000', probability: '60', expectedCloseDate: new Date('2025-01-30'), nextStep: 'Technical requirements review', labels: ['support', 'platform'] },
  { title: 'Analytics Dashboard MessageBird', value: '38000', probability: '75', expectedCloseDate: new Date('2024-12-28'), nextStep: 'Proposal under review', labels: ['analytics', 'dashboard'] },
  { title: 'Mobile Banking Solutions Bunq', value: '52000', probability: '55', expectedCloseDate: new Date('2025-03-15'), nextStep: 'Security compliance discussion', labels: ['mobile', 'banking'] },
  { title: 'ERP System Upgrade Exact', value: '73000', probability: '65', expectedCloseDate: new Date('2025-02-10'), nextStep: 'Budget approval pending', labels: ['erp', 'upgrade'] },
  
  // Early stage deals
  { title: 'Fleet Management System TomTom', value: '95000', probability: '40', expectedCloseDate: new Date('2025-04-01'), nextStep: 'Initial requirements gathering', labels: ['fleet', 'management'] },
  { title: 'Delivery Optimization Platform Takeaway', value: '42000', probability: '30', expectedCloseDate: new Date('2025-03-20'), nextStep: 'Stakeholder introductions', labels: ['delivery', 'optimization'] },
  { title: 'E-commerce Analytics Coolblue', value: '58000', probability: '50', expectedCloseDate: new Date('2025-02-28'), nextStep: 'Technical feasibility study', labels: ['e-commerce', 'analytics'] },
  
  // Additional pipeline filler deals
  { title: 'API Management Solution Adyen', value: '28000', probability: '85', expectedCloseDate: new Date('2024-12-31'), nextStep: 'Final pricing confirmation', labels: ['api', 'management'] },
  { title: 'Data Warehouse Booking.com', value: '115000', probability: '35', expectedCloseDate: new Date('2025-05-15'), nextStep: 'Architecture proposal review', labels: ['data', 'warehouse'] },
  { title: 'Fraud Detection System Mollie', value: '76000', probability: '60', expectedCloseDate: new Date('2025-01-25'), nextStep: 'POC results presentation', labels: ['fraud', 'security'] },
  { title: 'Search Infrastructure Elastic', value: '89000', probability: '45', expectedCloseDate: new Date('2025-04-10'), nextStep: 'Technical deep dive session', labels: ['search', 'infrastructure'] },
  { title: 'Communication Hub MessageBird', value: '34000', probability: '70', expectedCloseDate: new Date('2025-01-18'), nextStep: 'Integration timeline discussion', labels: ['communication', 'hub'] }
];

export async function seedMockLeads() {
  try {
    console.log('🌱 Starting mock leads seeding...');

    // Get the first client from the database to add leads to
    const [existingClient] = await db.select().from(clients).limit(1);
    
    if (!existingClient) {
      console.log('❌ No client found. Please run the main seed script first.');
      return;
    }

    console.log(`✅ Using client: ${existingClient.companyName} (${existingClient.id})`);

    // Insert mock companies
    console.log('📦 Creating mock companies...');
    const insertedCompanies = await db.insert(companies).values(
      mockCompaniesData.map(company => ({
        ...company,
        clientId: existingClient.id as string,
        keywords: JSON.stringify(company.keywords)
      }))
    ).returning();

    console.log(`✅ Created ${insertedCompanies.length} companies`);

    // Insert mock contacts
    console.log('👥 Creating mock contacts...');
    const contactsWithCompanies = mockContactsData.map((contact, index) => {
      const companyIndex = Math.floor(index / (mockContactsData.length / insertedCompanies.length));
      const company = insertedCompanies[companyIndex] || insertedCompanies[0];
      
      return {
        ...contact,
        clientId: existingClient.id as string,
        companyId: company?.id || insertedCompanies[0]?.id || '',
        status: ['cold', 'warm', 'hot'][Math.floor(Math.random() * 3)]
      };
    });

    const insertedContacts = await db.insert(contacts).values(contactsWithCompanies).returning();

    console.log(`✅ Created ${insertedContacts.length} contacts`);

    // Create pipeline with stages
    console.log('📊 Creating mock pipeline...');
    const [mockPipeline] = await db.insert(pipelines).values({
      clientId: existingClient.id,
      name: 'Sales Pipeline',
    }).returning();

    if (!mockPipeline) {
      throw new Error('Failed to create mock pipeline');
    }

    // Create pipeline stages
    const stageNames = ['Lead', 'Qualified', 'Demo', 'Proposal', 'Negotiation', 'Won', 'Lost'];
    const stageColors = ['#64748b', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#10b981', '#6b7280'];
    
    const mockStages = await db.insert(pipelineStages).values(
      stageNames.map((name, index) => ({
        pipelineId: mockPipeline.id,
        name,
        orderIndex: index,
        color: stageColors[index],
      }))
    ).returning();

    console.log(`✅ Created pipeline with ${mockStages.length} stages`);

    // Create mock deals distributed across stages
    console.log('💼 Creating mock deals...');
    const dealsWithStages = mockDealsData.map((deal, index) => {
      // Distribute deals across stages (more in early stages)
      const stageWeights = [3, 4, 2, 2, 1, 1, 0]; // More deals in Lead/Qualified stages
      let stageIndex = 0;
      const random = Math.random() * 13; // Total weight
      let cumulative = 0;
      
      for (let i = 0; i < stageWeights.length; i++) {
        cumulative += stageWeights[i];
        if (random <= cumulative) {
          stageIndex = i;
          break;
        }
      }

      // Assign to contact (round-robin style)
      const contactIndex = index % insertedContacts.length;
      const contact = insertedContacts[contactIndex];

      return {
        pipelineId: mockPipeline.id,
        stageId: mockStages[stageIndex]?.id || mockStages[0].id,
        clientId: existingClient.id,
        title: deal.title,
        value: deal.value,
        probability: deal.probability,
        expectedCloseDate: deal.expectedCloseDate,
        nextStep: deal.nextStep,
        labels: deal.labels,
        contactId: contact?.id || null,
        companyId: contact?.companyId || null,
        status: stageIndex === 5 ? 'won' : stageIndex === 6 ? 'lost' : 'open',
        stageEnteredAt: new Date(Date.now() - Math.random() * 14 * 24 * 60 * 60 * 1000), // Random date within last 2 weeks
        lastActivityAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Random date within last week
      };
    });

    const insertedDeals = await db.insert(deals).values(dealsWithStages).returning();

    console.log(`✅ Created ${insertedDeals.length} deals`);
    console.log('🎉 Mock leads seeding completed!');
    console.log(`Total companies: ${insertedCompanies.length}`);
    console.log(`Total contacts: ${insertedContacts.length}`);
    console.log(`Total pipeline: 1 with ${mockStages.length} stages`);
    console.log(`Total deals: ${insertedDeals.length}`);
    
    // Print distribution of deals by stage
    const dealsByStage = mockStages.map(stage => ({
      stage: stage.name,
      count: insertedDeals.filter(deal => deal.stageId === stage.id).length
    }));
    console.log('📊 Deals distribution by stage:');
    dealsByStage.forEach(({ stage, count }) => {
      console.log(`   ${stage}: ${count} deals`);
    });
    
    return {
      companies: insertedCompanies,
      contacts: insertedContacts,
      pipeline: mockPipeline,
      stages: mockStages,
      deals: insertedDeals,
      clientId: existingClient.id
    };
  } catch (error) {
    console.error('❌ Mock leads seeding failed:', error);
    throw error;
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedMockLeads()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}