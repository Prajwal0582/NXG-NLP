/** Admin › Accounts prototype data. Account names and IDs match the Move User data (data/moveUser.ts). */
export interface AdminAccount {
  name: string;
  email: string;
  thinkId: string;
  phone: string;
  active: boolean;
  internal: boolean;
}

/** Accounts used by other flows come first so they are easy to open. */
const NAMED: AdminAccount[] = [
  { name: "Smart Health", email: "franksmith@smartheart.com", thinkId: "25910245", phone: "(402) 555-0147", active: true, internal: false },
  { name: "X Company", email: "admin@xcompany.com", thinkId: "25910318", phone: "(212) 555-0148", active: true, internal: false },
  { name: "Blue Ridge Realty", email: "office@blueridgerealty.com", thinkId: "25910630", phone: "(828) 555-0190", active: true, internal: false },
  { name: "Northwind Insurance", email: "ops@northwindins.com", thinkId: "25910422", phone: "(402) 555-0143", active: false, internal: false },
  { name: "John Smith", email: "john.smith@gmail.com", thinkId: "25910664", phone: "(512) 555-0131", active: true, internal: false },
  { name: "Maria Lopez", email: "maria.lopez@outlook.com", thinkId: "25910511", phone: "(305) 555-0177", active: true, internal: false },
];

const FIRST = ["Acme", "Summit", "Harbor", "Pioneer", "Lakeside", "Granite", "Evergreen", "Redwood", "Beacon", "Keystone", "Meridian", "Riverside"];
const SECOND = ["Dental", "Insurance", "Realty", "Roofing", "Logistics", "Marketing", "Health", "Auto Group", "Legal", "Solar"];

export const ADMIN_ACCOUNTS: AdminAccount[] = [
  ...NAMED,
  ...Array.from({ length: 58 }, (_, i) => {
    const name = `${FIRST[i % FIRST.length]} ${SECOND[(i * 7) % SECOND.length]}`;
    const slug = name.toLowerCase().replace(/[^a-z]+/g, "");
    const internal = i % 11 === 4;
    return {
      name,
      email: internal ? `${slug}.test@data-axle.com` : `contact@${slug}.com`,
      thinkId: String(25911015 + i * 7919),
      phone: `(${402 + (i % 90)}) 555-0${String(100 + ((i * 37) % 100))}`,
      active: i % 9 !== 3,
      internal,
    };
  }),
];
