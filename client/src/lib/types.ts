import { Timestamp } from "firebase/firestore";

export type UserRole = "citizen" | "staff" | "admin";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  address: string;
  purok?: string;
  houseNo?: string;
  streetName?: string;
  sex?: string;
  civilStatus?: string;
  dateOfBirth?: string;
  religion?: string;
  citizenship?: string;
  barangayId: string;
  photoURL?: string;
  idDocumentURL?: string;
  lastName?: string;
  firstName?: string;
  middleName?: string;
  createdAt: Timestamp;
}

export interface BarangaySettings {
  id: string;
  clerkName: string;
  kagawadName: string;
  secretaryName: string;
  punongBarangay: string;
  updatedAt: Timestamp;
  updatedBy: string;
}

export interface ClearanceRequest {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  userAddress?: string;
  userPurok?: string;
  userHouseNo?: string;
  userStreetName?: string;
  userPhotoURL?: string;
  userLastName?: string;
  userFirstName?: string;
  userMiddleName?: string;
  purpose: string;
  attachments: string[];
  status: "Pending" | "Validated" | "Approved" | "Rejected";
  staffId?: string;
  staffNotes?: string;
  referenceNo: string;
  createdAt: Timestamp;
  updatedAt?: Timestamp;
  clearanceId?: string; // For linking to approved clearance
}

export interface Clearance {
  id: string;
  userId: string;
  userName: string;
  userAddress: string;
  userPurok?: string;
  userHouseNo?: string;
  userStreetName?: string;
  userSex?: string;
  userCivilStatus?: string;
  userAge?: string;
  userDateOfBirth?: string;
  userReligion?: string;
  userCitizenship?: string;
  userPhotoURL?: string;
  userLastName?: string;
  userFirstName?: string;
  userMiddleName?: string;
  requestId: string;
  referenceNo: string;
  purpose: string;
  qrData: string;
  issuedAt: Timestamp;
  validUntil: Timestamp;
  issuedBy: string;
  clerkName?: string;
  kagawadName?: string;
  secretaryName?: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  userId: string;
  userName?: string;
  details?: string;
  timestamp: Timestamp;
}

export interface DashboardStats {
  totalRequests: number;
  pendingRequests: number;
  approvedRequests: number;
  rejectedRequests: number;
}
