import { createContext, useContext, useEffect, useState } from "react";
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp, Timestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import type { UserProfile, UserRole } from "@/lib/types";

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string, role?: UserRole) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  updateUserProfile: (data: Partial<UserProfile>) => Promise<void>;
  refreshUserProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserProfile = async (firebaseUser: User): Promise<UserProfile | null> => {
    try {
      const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        return {
          id: userDoc.id,
          name: data.name || firebaseUser.displayName || "User",
          email: data.email || firebaseUser.email || "",
          role: data.role || "citizen",
          address: data.address || "",
          purok: data.purok || "",
          houseNo: data.houseNo || "",
          streetName: data.streetName || "",
          barangayId: data.barangayId || "",
          photoURL: data.photoURL || firebaseUser.photoURL || undefined,
          idDocumentURL: data.idDocumentURL,
          lastName: data.lastName || "",
          firstName: data.firstName || "",
          middleName: data.middleName || "",
          sex: data.sex || "",
          civilStatus: data.civilStatus || "",
          dateOfBirth: data.dateOfBirth || "",
          religion: data.religion || "",
          citizenship: data.citizenship || "",
          createdAt: data.createdAt,
        } as UserProfile;
      }
      return null;
    } catch (error) {
      console.error("Error fetching user profile:", error);
      return null;
    }
  };

  const createDefaultProfile = async (firebaseUser: User): Promise<UserProfile> => {
    const profileData = {
      name: firebaseUser.displayName || "User",
      email: firebaseUser.email || "",
      role: "citizen" as UserRole,
      address: "",
      purok: "",
      houseNo: "",
      streetName: "",
      barangayId: "",
      photoURL: firebaseUser.photoURL || undefined,
      lastName: "",
      firstName: "",
      middleName: "",
      sex: "",
      civilStatus: "",
      dateOfBirth: "",
      religion: "",
      citizenship: "",
      createdAt: serverTimestamp(),
    };

    await setDoc(doc(db, "users", firebaseUser.uid), profileData);

    return {
      id: firebaseUser.uid,
      ...profileData,
      createdAt: profileData.createdAt as any,
    };
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        try {
          let profile = await fetchUserProfile(firebaseUser);

          if (!profile) {
            profile = await createDefaultProfile(firebaseUser);
          }

          setUserProfile(profile);
        } catch (error) {
          console.error("Error loading user profile:", error);
          setUserProfile(null);
        }
      } else {
        setUserProfile(null);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { user: signedInUser } = await signInWithEmailAndPassword(auth, email, password);

    let profile = await fetchUserProfile(signedInUser);
    if (!profile) {
      profile = await createDefaultProfile(signedInUser);
    }
    setUserProfile(profile);
  };

  const signUp = async (email: string, password: string, name: string, role: UserRole = "citizen") => {
    const { user: newUser } = await createUserWithEmailAndPassword(auth, email, password);

    const profileData = {
      name,
      email,
      role,
      address: "",
      purok: "",
      houseNo: "",
      streetName: "",
      barangayId: "",
      createdAt: serverTimestamp(),
    };

    await setDoc(doc(db, "users", newUser.uid), profileData);

    setUserProfile({
      id: newUser.uid,
      ...profileData,
      createdAt: profileData.createdAt as any,
    });
  };

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    const { user: googleUser } = await signInWithPopup(auth, provider);

    let profile = await fetchUserProfile(googleUser);

    if (!profile) {
      profile = await createDefaultProfile(googleUser);
    }

    setUserProfile(profile);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setUserProfile(null);
  };

  const updateUserProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;

    try {
      // Update in Firestore with merge to preserve existing fields
      await setDoc(doc(db, "users", user.uid), data, { merge: true });

      // Fetch the updated profile to ensure we have the latest data
      const updatedProfile = await fetchUserProfile(user);
      if (updatedProfile) {
        setUserProfile(updatedProfile);
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      throw error;
    }
  };

  const refreshUserProfile = async () => {
    if (!user) return;

    const profile = await fetchUserProfile(user);
    if (profile) {
      setUserProfile(profile);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        signIn,
        signUp,
        signInWithGoogle,
        signOut,
        updateUserProfile,
        refreshUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}