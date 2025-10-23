import { db } from './src/client';
import { profiles } from './src/schema';
import { eq } from 'drizzle-orm';

async function createMissingProfile() {
  const userId = 'a53e1c14-81fd-4643-b24c-6bb0b4f805ba';
  
  console.log('=== Creating Missing Profile via Drizzle ===');
  console.log('User ID:', userId);
  console.log();

  try {
    // Check existing profiles
    console.log('1. Checking existing profiles...');
    const existingProfiles = await db.select().from(profiles);
    console.log(`Found ${existingProfiles.length} existing profiles`);
    if (existingProfiles.length > 0) {
      console.log('Existing profiles:', existingProfiles);
    }

    // Create the profile
    console.log('\n2. Creating profile...');
    const result = await db.insert(profiles).values({
      userId: userId,
      fullName: 'Test User',
      createdAt: new Date()
    }).returning();

    console.log('✅ Profile created:', result[0]);

    // Verify
    console.log('\n3. Verifying profile...');
    const verification = await db.select().from(profiles).where(eq(profiles.userId, userId));
    console.log('✅ Profile verified:', verification[0]);

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

createMissingProfile();