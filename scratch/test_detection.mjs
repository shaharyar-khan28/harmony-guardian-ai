const adminDepartments = [
  { id: "cse", name: "Computer Science & Engineering", shortName: "CSE" },
  { id: "ee", name: "Electrical Engineering", shortName: "EE" },
  { id: "extc", name: "Electronics & Telecommunication Engineering", shortName: "EXTC" },
  { id: "chem", name: "Chemical Engineering", shortName: "Chem" },
  { id: "textile", name: "Textile Engineering", shortName: "Textile" },
  { id: "mech", name: "Mechanical Engineering", shortName: "Mech" },
  { id: "civil", name: "Civil Engineering", shortName: "Civil" },
  { id: "antiragging", name: "Anti-Ragging Committee", shortName: "Anti-Ragging" },
  { id: "hostel", name: "Hostel & Mess", shortName: "Hostel/Mess" },
  { id: "security", name: "Campus Security", shortName: "Security" },
  { id: "superadmin", name: "Admin", shortName: "Admin" },
];

const keywordMap = {
  chem: ["chemical", "chem"],
  extc: ["electronics", "extc", "telecommunication", "entc"],
  mech: ["mechanical", "mech"],
  civil: ["civil"],
  textile: ["textile"],
  ee: ["electrical", "ee"],
  cse: ["computer", "cse", "it"],
  hostel: ["hostel", "mess", "warden", "chief"],
  firstyear: ["first year", "fy"],
  antiragging: ["ragging", "antiragging", "antiraaging"],
  security: ["security", "guard"],
};

const cleanString = (str) => {
  let s = str.toLowerCase();
  s = s.replace(/(head|admin|faculty|dean|officer|dept|chief|warden)/g, " $1 ");
  return s.replace(/[^a-z0-9]/g, " ");
};

function detect(userEmail, userFullName) {
  const cleanEmail = cleanString(userEmail);
  const cleanName = cleanString(userFullName);
  console.log(`Cleaned - Email: "${cleanEmail}", Name: "${cleanName}"`);

  const matchedDept = adminDepartments.find((d) => {
    const id = d.id.toLowerCase();
    if (id === "superadmin") return false;
    
    const keywords = keywordMap[id] || [id, d.shortName.toLowerCase()];
    const matchFound = keywords.some(k => {
      const cleanKeyword = k.toLowerCase().replace(/[^a-z0-9]/g, " ");
      const regex = new RegExp(`\\b${cleanKeyword}\\b`, "i");
      return regex.test(cleanEmail) || regex.test(cleanName);
    });

    return matchFound;
  });

  return matchedDept ? matchedDept.id : "superadmin";
}

// Let's test with various inputs:
console.log("headentc@123 ->", detect("headentc@123", "headentc"));
console.log("entchead@123 ->", detect("entchead@123", "entchead"));
console.log("headentc@gmail.com ->", detect("headentc@gmail.com", "headentc"));
