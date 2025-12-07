import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  QueryConstraint,
} from "firebase/firestore";
import { db } from "./firebase";
import type { UserProfile, ClearanceRequest, Clearance, ActivityLog } from "./types";

function generateReferenceNo(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `BC-${year}${month}${day}-${random}`;
}

export async function uploadFile(file: File, path: string): Promise<string> {
  try {
    // Convert file to base64
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(reader.result as string);
      };
      reader.onerror = () => {
        reject(new Error("Failed to read file"));
      };
      reader.readAsDataURL(file);
    });
  } catch (error) {
    console.error("Error uploading file:", error);
    throw new Error("Failed to upload file. Please try again.");
  }
}

export async function createClearanceRequest(
  userId: string,
  userName: string,
  userEmail: string,
  purpose: string,
  attachments: string[] = [],
  userProfile?: {
    address?: string;
    purok?: string;
    houseNo?: string;
    streetName?: string;
    photoURL?: string;
    lastName?: string;
    firstName?: string;
    middleName?: string;
  }
): Promise<string> {
  try {
    const referenceNo = generateReferenceNo();
    const requestData = {
      userId,
      userName,
      userEmail,
      userAddress: userProfile?.address || "",
      userPurok: userProfile?.purok || "",
      userHouseNo: userProfile?.houseNo || "",
      userStreetName: userProfile?.streetName || "",
      userPhotoURL: userProfile?.photoURL || "",
      userLastName: userProfile?.lastName || "",
      userFirstName: userProfile?.firstName || "",
      userMiddleName: userProfile?.middleName || "",
      purpose,
      attachments,
      status: "Pending" as const,
      referenceNo,
      createdAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, "requests"), requestData);
    
    await logActivity(userId, userName, "Submitted clearance request", `Reference: ${referenceNo}`);
    
    return docRef.id;
  } catch (error) {
    console.error("Error creating clearance request:", error);
    throw new Error("Failed to submit request. Please try again.");
  }
}

export async function getUserRequests(userId: string): Promise<ClearanceRequest[]> {
  try {
    const q = query(
      collection(db, "requests"),
      where("userId", "==", userId),
      orderBy("createdAt", "desc")
    );
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as ClearanceRequest));
  } catch (error) {
    console.error("Error fetching user requests:", error);
    return [];
  }
}

export async function getAllRequests(statusFilter?: string): Promise<ClearanceRequest[]> {
  try {
    let constraints: QueryConstraint[] = [orderBy("createdAt", "desc")];
    
    if (statusFilter && statusFilter !== "all") {
      constraints = [where("status", "==", statusFilter), ...constraints];
    }
    
    const q = query(collection(db, "requests"), ...constraints);
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as ClearanceRequest));
  } catch (error) {
    console.error("Error fetching all requests:", error);
    return [];
  }
}

export async function getPendingRequests(): Promise<ClearanceRequest[]> {
  try {
    const q = query(
      collection(db, "requests"),
      where("status", "in", ["Pending", "Validated"]),
      orderBy("createdAt", "desc")
    );
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as ClearanceRequest));
  } catch (error) {
    console.error("Error fetching pending requests:", error);
    return [];
  }
}

export async function updateRequestStatus(
  requestId: string,
  status: ClearanceRequest["status"],
  staffId: string,
  staffNotes?: string
): Promise<void> {
  try {
    await updateDoc(doc(db, "requests", requestId), {
      status,
      staffId,
      staffNotes: staffNotes || "",
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error updating request status:", error);
    throw new Error("Failed to update request status. Please try again.");
  }
}

export async function approveRequest(
  request: ClearanceRequest,
  staffId: string,
  staffName: string
): Promise<string> {
  try {
    const userDoc = await getDoc(doc(db, "users", request.userId));
    const userData = userDoc.exists() ? userDoc.data() as UserProfile : null;
    
    const settings = await getBarangaySettings();
    
    const validUntil = new Date();
    validUntil.setMonth(validUntil.getMonth() + 6);
    
    const qrData = JSON.stringify({
      referenceNo: request.referenceNo,
      name: userData?.name || request.userName || "Unknown",
      issuedAt: new Date().toISOString(),
      validUntil: validUntil.toISOString(),
      verified: true,
    });
    
    // Calculate age from date of birth
    let userAge = "";
    if (userData?.dateOfBirth) {
      const birthDate = new Date(userData.dateOfBirth);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      userAge = age.toString();
    }
    
    const clearanceData = {
      userId: request.userId,
      userName: userData?.name || request.userName || "Unknown",
      userAddress: userData?.address || "",
      userPurok: userData?.purok || "",
      userHouseNo: userData?.houseNo || "",
      userStreetName: userData?.streetName || "",
      userSex: userData?.sex || "",
      userCivilStatus: userData?.civilStatus || "",
      userAge: userAge,
      userDateOfBirth: userData?.dateOfBirth || "",
      userReligion: userData?.religion || "",
      userCitizenship: userData?.citizenship || "",
      userPhotoURL: userData?.photoURL || "",
      userLastName: userData?.lastName || request.userLastName || "",
      userFirstName: userData?.firstName || request.userFirstName || "",
      userMiddleName: userData?.middleName || request.userMiddleName || "",
      requestId: request.id,
      referenceNo: request.referenceNo,
      purpose: request.purpose,
      qrData,
      issuedAt: serverTimestamp(),
      validUntil: Timestamp.fromDate(validUntil),
      issuedBy: settings?.punongBarangay || staffName,
      clerkName: settings?.clerkName || "BARANGAY CLERK",
      kagawadName: settings?.kagawadName || "BARANGAY KAGAWAD",
      secretaryName: settings?.secretaryName || "BARANGAY SECRETARY",
    };
    
    const clearanceRef = await addDoc(collection(db, "clearances"), clearanceData);
    
    // Update the request with the clearanceId and set status to Approved
    await updateDoc(doc(db, "requests", request.id), {
      status: "Approved",
      staffId,
      clearanceId: clearanceRef.id,
      updatedAt: serverTimestamp(),
    });
    
    await logActivity(staffId, staffName, "Approved clearance request", `Reference: ${request.referenceNo}`);
    
    return clearanceRef.id;
  } catch (error) {
    console.error("Error approving request:", error);
    throw new Error("Failed to approve request. Please try again.");
  }
}

export async function rejectRequest(
  request: ClearanceRequest,
  staffId: string,
  staffName: string,
  reason: string
): Promise<void> {
  try {
    await updateRequestStatus(request.id, "Rejected", staffId, reason);
    await logActivity(staffId, staffName, "Rejected clearance request", `Reference: ${request.referenceNo}, Reason: ${reason}`);
  } catch (error) {
    console.error("Error rejecting request:", error);
    throw new Error("Failed to reject request. Please try again.");
  }
}

export async function getClearance(clearanceId: string): Promise<Clearance | null> {
  try {
    const docRef = await getDoc(doc(db, "clearances", clearanceId));
    if (!docRef.exists()) return null;
    return { id: docRef.id, ...docRef.data() } as Clearance;
  } catch (error) {
    console.error("Error fetching clearance:", error);
    return null;
  }
}

export async function getClearanceByReference(referenceNo: string): Promise<Clearance | null> {
  try {
    const q = query(collection(db, "clearances"), where("referenceNo", "==", referenceNo));
    const snapshot = await getDocs(q);
    if (snapshot.empty) return null;
    const docData = snapshot.docs[0];
    return { id: docData.id, ...docData.data() } as Clearance;
  } catch (error) {
    console.error("Error fetching clearance by reference:", error);
    return null;
  }
}

export async function getUserClearances(userId: string): Promise<Clearance[]> {
  try {
    const q = query(
      collection(db, "clearances"),
      where("userId", "==", userId)
    );
    
    const snapshot = await getDocs(q);
    // Sort in memory instead of using orderBy to avoid index requirement
    const clearances = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Clearance));
    return clearances.sort((a, b) => {
      const aTime = a.issuedAt?.toMillis?.() || 0;
      const bTime = b.issuedAt?.toMillis?.() || 0;
      return bTime - aTime;
    });
  } catch (error) {
    console.error("Error fetching user clearances:", error);
    return [];
  }
}

export async function logActivity(
  userId: string,
  userName: string,
  action: string,
  details?: string
): Promise<void> {
  try {
    await addDoc(collection(db, "activityLogs"), {
      userId,
      userName,
      action,
      details,
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error logging activity:", error);
  }
}

export async function getActivityLogs(limitCount: number = 50): Promise<ActivityLog[]> {
  try {
    const q = query(
      collection(db, "activityLogs"),
      orderBy("timestamp", "desc"),
      limit(limitCount)
    );
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as ActivityLog));
  } catch (error) {
    console.error("Error fetching activity logs:", error);
    return [];
  }
}

export function subscribeToActivityLogs(
  callback: (logs: ActivityLog[]) => void,
  limitCount: number = 50
): () => void {
  const q = query(
    collection(db, "activityLogs"),
    orderBy("timestamp", "desc"),
    limit(limitCount)
  );
  
  return onSnapshot(q, (snapshot) => {
    const logs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as ActivityLog));
    callback(logs);
  }, (error) => {
    console.error("Error in activity logs subscription:", error);
    callback([]);
  });
}

export function subscribeToRequests(
  callback: (requests: ClearanceRequest[]) => void,
  statusFilter?: string
): () => void {
  let constraints: QueryConstraint[] = [orderBy("createdAt", "desc")];
  
  if (statusFilter && statusFilter !== "all") {
    constraints = [where("status", "==", statusFilter), ...constraints];
  }
  
  const q = query(collection(db, "requests"), ...constraints);
  
  return onSnapshot(q, (snapshot) => {
    const requests = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as ClearanceRequest));
    callback(requests);
  }, (error) => {
    console.error("Error in requests subscription:", error);
    callback([]);
  });
}

export async function getDashboardStats(userId?: string): Promise<{
  totalRequests: number;
  pendingRequests: number;
  approvedRequests: number;
  rejectedRequests: number;
}> {
  try {
    let baseQuery = collection(db, "requests");
    let constraints: QueryConstraint[] = [];
    
    if (userId) {
      constraints.push(where("userId", "==", userId));
    }
    
    const q = query(baseQuery, ...constraints);
    const snapshot = await getDocs(q);
    
    const stats = {
      totalRequests: 0,
      pendingRequests: 0,
      approvedRequests: 0,
      rejectedRequests: 0,
    };
    
    snapshot.docs.forEach((doc) => {
      const data = doc.data();
      stats.totalRequests++;
      if (data.status === "Pending" || data.status === "Validated") {
        stats.pendingRequests++;
      } else if (data.status === "Approved") {
        stats.approvedRequests++;
      } else if (data.status === "Rejected") {
        stats.rejectedRequests++;
      }
    });
    
    return stats;
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    return {
      totalRequests: 0,
      pendingRequests: 0,
      approvedRequests: 0,
      rejectedRequests: 0,
    };
  }
}

export async function getBarangaySettings(): Promise<import("./types").BarangaySettings | null> {
  try {
    const q = query(collection(db, "barangaySettings"), limit(1));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      // Return default settings if none exist
      return {
        id: "",
        clerkName: "BARANGAY CLERK",
        kagawadName: "BARANGAY KAGAWAD",
        secretaryName: "BARANGAY SECRETARY",
        punongBarangay: "PUNONG BARANGAY",
        updatedAt: Timestamp.now(),
        updatedBy: "",
      };
    }
    const docData = snapshot.docs[0];
    return { id: docData.id, ...docData.data() } as import("./types").BarangaySettings;
  } catch (error) {
    console.error("Error fetching barangay settings:", error);
    return null;
  }
}

export async function updateBarangaySettings(
  settings: Omit<import("./types").BarangaySettings, "id" | "updatedAt">,
  userId: string
): Promise<void> {
  try {
    const q = query(collection(db, "barangaySettings"), limit(1));
    const snapshot = await getDocs(q);
    
    const settingsData = {
      ...settings,
      updatedAt: serverTimestamp(),
      updatedBy: userId,
    };
    
    if (snapshot.empty) {
      await addDoc(collection(db, "barangaySettings"), settingsData);
    } else {
      await updateDoc(doc(db, "barangaySettings", snapshot.docs[0].id), settingsData);
    }
  } catch (error) {
    console.error("Error updating barangay settings:", error);
    throw new Error("Failed to update barangay settings. Please try again.");
  }
}
