/**
 * Generate 1500 diverse random users with varied religions, castes, states, etc.
 * Run: pnpm db:seed
 */
import { prisma } from "../lib/prisma.js";
import { buildUserText, generateEmbedding } from "../services/embeddings.js";

// Diverse data for Indian matrimonial platform
const RELIGIONS = [
  { name: "Hindu", weight: 45 },
  { name: "Muslim", weight: 20 },
  { name: "Christian", weight: 12 },
  { name: "Sikh", weight: 8 },
  { name: "Jain", weight: 5 },
  { name: "Buddhist", weight: 5 },
  { name: "Parsi", weight: 2 },
  { name: "Jewish", weight: 1 },
  { name: "Other", weight: 2 },
];

const CASTES_BY_RELIGION: Record<string, string[]> = {
  Hindu: [
    "Brahmin", "Kshatriya", "Vaishya", "Kayastha", "Rajput", "Maratha", "Jat", "Yadav",
    "Reddy", "Nair", "Patel", "Agarwal", "Gupta", "Sharma", "Iyer", "Iyengar", "Nambiar",
    "Pillai", "Naidu", "Chetty", "Mudaliar", "Gounder", "Vanniyar", "Thevar", "Ezhava",
    "Lingayat", "Vokkaliga", "Bunt", "Kamma", "Kapu", "Velama", "Bania", "Khatri"
  ],
  Muslim: [
    "Sheikh", "Syed", "Pathan", "Mughal", "Ansari", "Khan", "Qureshi", "Malik",
    "Hashmi", "Rizvi", "Bohra", "Memon", "Khoja", "Mapilla", "Lebbai"
  ],
  Christian: [
    "Roman Catholic", "Protestant", "Syrian Christian", "Marthomite", "CSI", "CNI",
    "Jacobite", "Orthodox", "Pentecostal", "Baptist", "Methodist", "Lutheran"
  ],
  Sikh: [
    "Jat Sikh", "Khatri Sikh", "Arora Sikh", "Ramgarhia", "Saini", "Labana",
    "Ahluwalia", "Mazabi", "Ramdasia"
  ],
  Jain: [
    "Digambar", "Shwetambar", "Agarwal Jain", "Oswal", "Porwal", "Khandelwal"
  ],
  Buddhist: [
    "Mahayana", "Theravada", "Vajrayana", "Neo-Buddhist", "Ambedkarite"
  ],
  Parsi: ["Parsi"],
  Jewish: ["Jewish"],
  Other: ["Unspecified"],
};

const STATES = [
  { name: "Maharashtra", cities: ["Mumbai", "Pune", "Nagpur", "Nashik", "Aurangabad", "Thane"] },
  { name: "Tamil Nadu", cities: ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem"] },
  { name: "Karnataka", cities: ["Bangalore", "Mysore", "Hubli", "Mangalore", "Belgaum"] },
  { name: "Delhi", cities: ["New Delhi", "Dwarka", "Rohini", "Saket", "Janakpuri"] },
  { name: "Uttar Pradesh", cities: ["Lucknow", "Noida", "Kanpur", "Agra", "Varanasi", "Ghaziabad"] },
  { name: "Gujarat", cities: ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Gandhinagar"] },
  { name: "West Bengal", cities: ["Kolkata", "Howrah", "Durgapur", "Siliguri", "Asansol"] },
  { name: "Andhra Pradesh", cities: ["Hyderabad", "Vijayawada", "Visakhapatnam", "Tirupati", "Guntur"] },
  { name: "Telangana", cities: ["Hyderabad", "Warangal", "Nizamabad", "Karimnagar", "Khammam"] },
  { name: "Kerala", cities: ["Thiruvananthapuram", "Kochi", "Kozhikode", "Thrissur", "Kollam"] },
  { name: "Rajasthan", cities: ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Bikaner", "Ajmer"] },
  { name: "Punjab", cities: ["Chandigarh", "Ludhiana", "Amritsar", "Jalandhar", "Patiala"] },
  { name: "Haryana", cities: ["Gurgaon", "Faridabad", "Rohtak", "Panipat", "Karnal"] },
  { name: "Madhya Pradesh", cities: ["Bhopal", "Indore", "Gwalior", "Jabalpur", "Ujjain"] },
  { name: "Bihar", cities: ["Patna", "Gaya", "Muzaffarpur", "Bhagalpur", "Darbhanga"] },
  { name: "Odisha", cities: ["Bhubaneswar", "Cuttack", "Rourkela", "Brahmapur", "Sambalpur"] },
  { name: "Assam", cities: ["Guwahati", "Silchar", "Dibrugarh", "Jorhat", "Tezpur"] },
  { name: "Jharkhand", cities: ["Ranchi", "Jamshedpur", "Dhanbad", "Bokaro", "Hazaribagh"] },
  { name: "Chhattisgarh", cities: ["Raipur", "Bhilai", "Bilaspur", "Korba", "Durg"] },
  { name: "Uttarakhand", cities: ["Dehradun", "Haridwar", "Rishikesh", "Nainital", "Roorkee"] },
];

const MARITAL_STATUS = [
  { status: "Never Married", weight: 60 },
  { status: "Divorced", weight: 20 },
  { status: "Widowed", weight: 10 },
  { status: "Awaiting Divorce", weight: 5 },
  { status: "Annulled", weight: 5 },
];

const EDUCATION = [
  "High School", "Diploma", "Bachelor's", "Master's", "PhD", "MBA", "MBBS", "MD",
  "BDS", "MDS", "B.Tech", "M.Tech", "B.Com", "M.Com", "CA", "CS", "LLB", "LLM",
  "BBA", "BCA", "MCA", "B.Sc", "M.Sc", "B.A", "M.A", "B.Ed", "M.Ed", "B.Pharm", "M.Pharm"
];

const OCCUPATIONS = [
  "Software Engineer", "Doctor", "Lawyer", "Teacher", "Professor", "Accountant",
  "Business Owner", "Manager", "Consultant", "Architect", "Civil Engineer",
  "Mechanical Engineer", "Electrical Engineer", "Dentist", "Pharmacist", "Nurse",
  "Government Employee", "Bank Employee", "Marketing Professional", "HR Professional",
  "Financial Analyst", "Data Scientist", "Product Manager", "Designer", "Journalist",
  "Police Officer", "Army Officer", "Navy Officer", "Air Force Officer", "Pilot",
  "Chef", "Artist", "Musician", "Photographer", "Entrepreneur", "Researcher",
  "Scientist", "Lecturer", "IAS Officer", "IPS Officer", "Judge", "Real Estate"
];

const INCOME_RANGES = [
  "2-4 LPA", "4-6 LPA", "6-8 LPA", "8-10 LPA", "10-15 LPA", "15-20 LPA",
  "20-30 LPA", "30-50 LPA", "50-75 LPA", "75 LPA+", "Not Specified"
];

const SECTS_BY_RELIGION: Record<string, string[]> = {
  Hindu: ["Shaivite", "Vaishnavite", "Smartha", "Shakta", "Arya Samaj", "ISKCON", "Swaminarayan"],
  Muslim: ["Sunni", "Shia", "Sufi", "Ahmadiyya"],
  Christian: ["Catholic", "Protestant", "Orthodox", "Evangelical"],
  Sikh: ["Amritdhari", "Keshdhari", "Sehajdhari"],
  Jain: ["Digambar", "Shwetambar"],
  Buddhist: ["Mahayana", "Theravada", "Vajrayana"],
  Parsi: ["Zoroastrian"],
  Jewish: ["Orthodox", "Conservative", "Reform"],
  Other: [],
};

const ABOUT_TEMPLATES = [
  "I am a {occupation} based in {city}. I enjoy {hobby1} and {hobby2}. Looking for a meaningful connection.",
  "Working as a {occupation} in {city}. Passionate about {hobby1}. Family-oriented and value traditions.",
  "A {education} graduate working in {field}. Love {hobby1} and exploring new places. {personality} person.",
  "Simple and down-to-earth {occupation} from {city}. Enjoy {hobby1}, {hobby2}, and spending time with family.",
  "Career-focused {occupation} who believes in work-life balance. Interests include {hobby1} and {hobby2}.",
  "Creative professional working as a {occupation}. {personality} by nature. Love {hobby1}.",
  "Ambitious {occupation} with a passion for {hobby1}. Originally from {state}, now settled in {city}.",
  "{education} qualified professional. {personality} personality. Enjoy {hobby1} and {hobby2} in free time.",
];

const PARTNER_PREF_TEMPLATES = [
  "Looking for someone who is educated, family-oriented and has good values. {preference}",
  "Seeking a {adj} partner who is caring, understanding and shares similar interests.",
  "Want to meet someone who is {adj}, ambitious and believes in mutual respect.",
  "Looking for a life partner who values family, has a good sense of humor and is {adj}.",
  "Prefer someone well-educated with {adj} personality. Open to different backgrounds.",
  "Seeking a {adj} partner who is mature, responsible and ready for commitment.",
  "Looking for someone compassionate, {adj} and family-oriented with good values.",
  "Want a partner who is {adj}, supportive and believes in equal partnership.",
];

const HOBBIES = [
  "reading", "traveling", "cooking", "music", "movies", "yoga", "fitness", "photography",
  "painting", "dancing", "gardening", "writing", "hiking", "cycling", "swimming",
  "meditation", "cricket", "badminton", "tennis", "chess", "volunteering"
];

const PERSONALITIES = [
  "Friendly", "Calm", "Optimistic", "Ambitious", "Creative", "Caring", "Thoughtful",
  "Adventurous", "Intellectual", "Spiritual", "Practical", "Humorous", "Energetic"
];

const ADJECTIVES = [
  "kind", "loving", "understanding", "supportive", "honest", "sincere", "genuine",
  "caring", "respectful", "intelligent", "ambitious", "humble", "down-to-earth"
];

// Utility functions
function weightedRandom<T extends { weight: number }>(items: T[]): T {
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * totalWeight;
  
  for (const item of items) {
    random -= item.weight;
    if (random <= 0) return item;
  }
  return items[items.length - 1];
}

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomAge(): number {
  // Weighted towards 25-35 range
  const ranges = [
    { min: 21, max: 25, weight: 15 },
    { min: 26, max: 30, weight: 35 },
    { min: 31, max: 35, weight: 25 },
    { min: 36, max: 40, weight: 15 },
    { min: 41, max: 50, weight: 8 },
    { min: 51, max: 60, weight: 2 },
  ];
  const range = weightedRandom(ranges);
  return Math.floor(Math.random() * (range.max - range.min + 1)) + range.min;
}

function generateAbout(data: { occupation: string; city: string; state: string; education: string }): string {
  const template = randomFrom(ABOUT_TEMPLATES);
  const hobby1 = randomFrom(HOBBIES);
  let hobby2 = randomFrom(HOBBIES);
  while (hobby2 === hobby1) hobby2 = randomFrom(HOBBIES);
  
  return template
    .replace("{occupation}", data.occupation.toLowerCase())
    .replace("{city}", data.city)
    .replace("{state}", data.state)
    .replace("{education}", data.education)
    .replace("{field}", data.occupation.includes("Engineer") ? "technology" : "my field")
    .replace("{hobby1}", hobby1)
    .replace("{hobby2}", hobby2)
    .replace("{personality}", randomFrom(PERSONALITIES));
}

function generatePartnerPreference(): string {
  const template = randomFrom(PARTNER_PREF_TEMPLATES);
  const adj = randomFrom(ADJECTIVES);
  const preference = Math.random() > 0.5 
    ? `Age ${Math.floor(Math.random() * 5) + 23}-${Math.floor(Math.random() * 5) + 30} preferred.`
    : "";
  
  return template.replace("{adj}", adj).replace("{preference}", preference);
}

function generateUser(index: number) {
  const religion = weightedRandom(RELIGIONS).name;
  const castes = CASTES_BY_RELIGION[religion] || ["Unspecified"];
  const caste = randomFrom(castes);
  const sects = SECTS_BY_RELIGION[religion] || [];
  const sect = sects.length > 0 ? randomFrom(sects) : null;
  
  const stateData = randomFrom(STATES);
  const state = stateData.name;
  const city = randomFrom(stateData.cities);
  
  const gender = index % 2 === 0 ? "Male" : "Female"; // 50-50 split
  const maritalStatus = weightedRandom(MARITAL_STATUS).status;
  const age = randomAge();
  const education = randomFrom(EDUCATION);
  const occupation = randomFrom(OCCUPATIONS);
  const income = randomFrom(INCOME_RANGES);
  
  const about = generateAbout({ occupation, city, state, education });
  const partnerPreference = generatePartnerPreference();
  
  return {
    age,
    gender,
    maritalStatus,
    religion,
    caste,
    sect,
    state,
    city,
    education,
    occupation,
    income,
    about,
    partnerPreference,
  };
}

async function seedUsers(count: number = 1500) {
  console.log(`🚀 Generating ${count} diverse random users...`);
  
  const batchSize = 50;
  let created = 0;
  let embedded = 0;
  
  for (let i = 0; i < count; i += batchSize) {
    const batch = [];
    const currentBatch = Math.min(batchSize, count - i);
    
    for (let j = 0; j < currentBatch; j++) {
      batch.push(generateUser(i + j));
    }
    
    // Insert users
    const users = await prisma.user.createManyAndReturn({ data: batch });
    created += users.length;
    
    // Generate embeddings
    for (const user of users) {
      const content = buildUserText(user);
      try {
        const embedding = await generateEmbedding(content);
        const embeddingStr = `[${embedding.join(",")}]`;
        
        await prisma.$executeRawUnsafe(`
          INSERT INTO user_embeddings (id, user_id, content, embedding, created_at, updated_at)
          VALUES (gen_random_uuid(), $1, $2, $3::vector, NOW(), NOW())
        `, user.id, content, embeddingStr);
        
        embedded++;
      } catch (e) {
        console.error(`Failed to embed user ${user.id}:`, e);
      }
    }
    
    const progress = Math.round((created / count) * 100);
    console.log(`📈 Progress: ${created}/${count} users created, ${embedded} embedded (${progress}%)`);
    
    // Rate limiting
    if (i + batchSize < count) {
      await new Promise(r => setTimeout(r, 1000));
    }
  }
  
  // Stats
  const religionStats = await prisma.user.groupBy({
    by: ["religion"],
    _count: true,
  });
  
  const genderStats = await prisma.user.groupBy({
    by: ["gender"],
    _count: true,
  });
  
  console.log("\n✅ Seeding complete!");
  console.log("\n📊 Religion Distribution:");
  religionStats.forEach((r: { religion: string | null; _count: number }) => console.log(`   ${r.religion}: ${r._count}`));
  console.log("\n📊 Gender Distribution:");
  genderStats.forEach((g: { gender: string | null; _count: number }) => console.log(`   ${g.gender}: ${g._count}`));
  
  await prisma.$disconnect();
}

// Get count from command line
const count = parseInt(process.argv[2] || "1500");
seedUsers(count).catch(console.error);
