import { db } from './client';
import { users, clients, companies, contacts, pipelines, pipelineStages, deals } from './schema/index';

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seed...');

    // Now we can use Drizzle ORM properly since schema matches database
    const [demoUser] = await db.insert(users).values({
      id: 'demo-user-clerk-id-2',
      email: 'demo2@example.com',
      fullName: 'Demo User 2',
    }).onConflictDoUpdate({
      target: users.id,
      set: {
        email: 'demo2@example.com',
        fullName: 'Demo User 2',
      },
    }).returning();

    if (!demoUser) {
      throw new Error('Failed to create demo user');
    }

    console.log('✅ Created demo user');

    const [demoClient] = await db.insert(clients).values({
      ownerUserId: demoUser.id,
      companyName: 'Demo Company 2',
    }).returning();

    if (!demoClient) {
      throw new Error('Failed to create demo client');
    }

    console.log('✅ Created demo client');

    // Create demo companies
    const [company1] = await db.insert(companies).values({
      clientId: demoClient.id,
      name: 'TechCorp Inc.',
      industry: 'Technology',
      size: 500,
      websiteUrl: 'https://techcorp.com',
    }).returning();

    if (!company1) {
      throw new Error('Failed to create company1');
    }

    const [company2] = await db.insert(companies).values({
      clientId: demoClient.id,
      name: 'StartupXYZ',
      industry: 'SaaS',
      size: 25,
      websiteUrl: 'https://startupxyz.com',
    }).returning();

    if (!company2) {
      throw new Error('Failed to create company2');
    }

    console.log('✅ Created demo companies');

    // Create demo contacts with unique emails
    const [contact1] = await db.insert(contacts).values({
      clientId: demoClient.id,
      companyId: company1.id,
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe.demo@techcorp.com',
      functionGroup: 'Management',
      jobTitle: 'CTO',
    }).onConflictDoUpdate({
      target: contacts.email,
      set: {
        firstName: 'John',
        lastName: 'Doe',
        jobTitle: 'CTO',
      },
    }).returning();

    if (!contact1) {
      throw new Error('Failed to create contact1');
    }

    const [contact2] = await db.insert(contacts).values({
      clientId: demoClient.id,
      companyId: company2.id,
      firstName: 'Sarah',
      lastName: 'Smith',
      email: 'sarah.smith.demo@startupxyz.com',
      functionGroup: 'Management',
      jobTitle: 'CEO',
    }).onConflictDoUpdate({
      target: contacts.email,
      set: {
        firstName: 'Sarah',
        lastName: 'Smith',
        jobTitle: 'CEO',
      },
    }).returning();

    if (!contact2) {
      throw new Error('Failed to create contact2');
    }

    console.log('✅ Created demo contacts');

    // Create demo pipeline using Drizzle ORM
    const [demoPipeline] = await db.insert(pipelines).values({
      clientId: demoClient.id,
      name: 'Sales Pipeline 2024',
    }).returning();

    if (!demoPipeline) {
      throw new Error('Failed to create demo pipeline');
    }

    console.log('✅ Created demo pipeline');

    // Create pipeline stages
    const stageNames = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];
    const stages = await db.insert(pipelineStages).values(
      stageNames.map((name, index) => ({
        pipelineId: demoPipeline.id,
        name,
        orderIndex: index,
      }))
    ).returning();

    if (!stages || stages.length !== stageNames.length) {
      throw new Error('Failed to create all pipeline stages');
    }

    console.log('✅ Created pipeline stages');

    // Create demo deals
    await db.insert(deals).values([
      {
        clientId: demoClient.id,
        pipelineId: demoPipeline.id,
        stageId: stages[0]?.id || '', // Lead
        contactId: contact1.id,
        companyId: company1.id,
        title: 'Enterprise Software License',
        value: '25000',
        status: 'open',
      },
      {
        clientId: demoClient.id,
        pipelineId: demoPipeline.id,
        stageId: stages[1]?.id || '', // Qualified
        contactId: contact2.id,
        companyId: company2.id,
        title: 'Marketing Automation Setup',
        value: '12000',
        status: 'open',
      },
      {
        clientId: demoClient.id,
        pipelineId: demoPipeline.id,
        stageId: stages[2]?.id || '', // Proposal
        contactId: contact1.id,
        companyId: company1.id,
        title: 'Cloud Migration Project',
        value: '45000',
        status: 'open',
      },
      {
        clientId: demoClient.id,
        pipelineId: demoPipeline.id,
        stageId: stages[3]?.id || '', // Negotiation
        contactId: contact2.id,
        companyId: company2.id,
        title: 'CRM Integration',
        value: '8500',
        status: 'open',
      },
      {
        clientId: demoClient.id,
        pipelineId: demoPipeline.id,
        stageId: stages[4]?.id || '', // Won
        contactId: contact1.id,
        companyId: company1.id,
        title: 'Digital Transformation',
        value: '67000',
        status: 'won',
      }
    ]);

    console.log('✅ Created demo deals');
    console.log('🎉 Database seeding completed!');
    console.log(`Demo Pipeline ID: ${demoPipeline.id}`);
    console.log(`Demo Client ID: ${demoClient.id}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

seedDatabase();