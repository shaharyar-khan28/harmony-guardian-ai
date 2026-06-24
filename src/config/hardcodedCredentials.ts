export interface HardcodedUser {
  email: string;
  password: string;
  deptId: string;
  loginType: "faculty" | "head";
}

export const hardcodedUsers: HardcodedUser[] = [
  // Faculty
  { email: "CSE@123", password: "CSE123", deptId: "cse", loginType: "faculty" },
  { email: "ELECTRICAL@123", password: "ELECTRICAL123", deptId: "ee", loginType: "faculty" },
  { email: "EXTC@123", password: "EXTC123", deptId: "extc", loginType: "faculty" },
  { email: "CIVIL@123", password: "CIVIL123", deptId: "civil", loginType: "faculty" },
  { email: "MECH@123", password: "MECH123", deptId: "mech", loginType: "faculty" },
  { email: "TEXT@123", password: "TEXT123", deptId: "textile", loginType: "faculty" },
  { email: "CHEM@123", password: "CHEM123", deptId: "chem", loginType: "faculty" },
  { email: "TP@123", password: "TPJDIET", deptId: "tnp", loginType: "faculty" },
  { email: "HOSTEL@123", password: "HOSTEL", deptId: "hostel", loginType: "faculty" },

  // Head of Department
  { email: "CSEHEAD@123", password: "CSEHEAD123", deptId: "cse", loginType: "head" },
  { email: "ELECTRICALHEAD@123", password: "ELECTRICALHEAD123", deptId: "ee", loginType: "head" },
  { email: "EXTCHEAD@123", password: "EXTCHEAD123", deptId: "extc", loginType: "head" },
  { email: "CIVILHEAD@123", password: "CIVILHEAD123", deptId: "civil", loginType: "head" },
  { email: "MECHHEAD@123", password: "MECHHEAD123", deptId: "mech", loginType: "head" },
  { email: "TEXTHEAD@123", password: "TEXTHEAD123", deptId: "textile", loginType: "head" },
  { email: "CHEMHEAD@123", password: "CHEMHEAD123", deptId: "chem", loginType: "head" },

  // Super Admin
  { email: "SUPER@123", password: "SUPER", deptId: "superadmin", loginType: "head" },
];

export const findHardcodedUser = (email: string, password: string): HardcodedUser | undefined => {
  return hardcodedUsers.find(
    (u) => u.email.toUpperCase() === email.toUpperCase() && u.password === password
  );
};
