import { Mail, MapPin, Phone } from "lucide-react";

// Official contact details for GNAG/GAR-ZONE 5 OFANKOR. Change them here only.
export const ASSOCIATION_CONTACT = {
  phones: ["0244368822", "0591453762"],
  secretaryPhone: "0591453762",
  address: "South Ofankor, Light Industrial Estate, Accra",
  email: "ghanagaragesgarz5@gmail.com",
};

export function ContactDetails({ className = "" }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 ${className}`}>
      <span className="inline-flex items-center gap-1.5"><Phone size={12} />{ASSOCIATION_CONTACT.phones.join(" | ")}</span>
      <span className="inline-flex items-center gap-1.5"><MapPin size={12} />{ASSOCIATION_CONTACT.address}</span>
      <span className="inline-flex items-center gap-1.5"><Mail size={12} />{ASSOCIATION_CONTACT.email}</span>
    </div>
  );
}
