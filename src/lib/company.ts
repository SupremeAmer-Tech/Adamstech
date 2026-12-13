// Company details shown on the site. Fill in the blanks below; empty fields are simply not shown.

export interface Company {
  name: string;
  shortName: string;
  motto: string;
  description: string;
  base: string;
  coverage: string;
  yearsOfExperience: number | null;
  cacRegistered: boolean;
  cacNumber: string;
  address: string;
  email: string;
}

export const company: Company = {
  name: "Adam's Tech Plumbing Limited",
  shortName: "AdamsTech",
  motto: "Excellence and Integrity",
  description:
    "Plumbing for homes, businesses and estates. Based in Abuja and available in any state in Nigeria and outside Nigeria.",
  base: "Abuja, Nigeria",
  coverage: "We work from Abuja and travel to any state in Nigeria, and outside Nigeria too.",
  yearsOfExperience: null,
  cacRegistered: true,
  cacNumber: "",
  address: "",
  email: "",
};
