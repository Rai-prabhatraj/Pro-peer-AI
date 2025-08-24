import create from 'zustand';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, onSnapshot, increment } from 'firebase/firestore';
import { auth, db } from './firebase';

interface AuthState {
  user: User | null;
  credits: number;
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  setUser: (user: User | null) => void;
  setCredits: (credits: number) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  credits: 0,
  loading: true,
  setUser: (user) => {
    set({ user, loading: false });
    if (user) {
      // Subscribe to user's credits in Firestore
      const unsubscribe = onSnapshot(doc(db, 'users', user.uid), (doc) => {
        if (doc.exists()) {
          set({ credits: doc.data().credits || 0 });
        }
      });
      return () => unsubscribe();
    }
  },
  setCredits: (credits) => set({ credits }),
  
  updateCredits: async (creditsToAdd: number) => {
    const { user } = useAuthStore.getState();
    if (!user) return;
    
    try {
      const userRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        const currentCredits = userDoc.data().credits || 0;
        const newCredits = currentCredits + creditsToAdd;
        const totalCreditsEarned = (userDoc.data().totalCreditsEarned || 0) + creditsToAdd;
        
        await updateDoc(userRef, {
          credits: newCredits,
          totalCreditsEarned: totalCreditsEarned
        });
        
        set({ credits: newCredits });
      }
    } catch (error) {
      console.error('Error updating credits:', error);
    }
  },

  signIn: async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.addScope('https://www.googleapis.com/auth/userinfo.profile');
      provider.addScope('https://www.googleapis.com/auth/userinfo.email');
      
      // Use signInWithRedirect instead of signInWithPopup to avoid CORS issues
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      // Get Google-specific provider data
      const googleUser = user.providerData.find(
        (provider) => provider.providerId === 'google.com'
      );

      // Handle photo URL more safely
      let photoURL = googleUser?.photoURL || user.photoURL;
      
      // Only use proxy if the original URL is blocked
      if (photoURL && (photoURL.includes('googleusercontent.com') || photoURL.includes('lh3.googleusercontent.com'))) {
        try {
          // Test if original URL is accessible
          const testResponse = await fetch(photoURL, { method: 'HEAD' });
          if (!testResponse.ok) {
            photoURL = `https://images.weserv.nl/?url=${encodeURIComponent(photoURL)}`;
          }
        } catch (error) {
          // If fetch fails, use proxy
          photoURL = `https://images.weserv.nl/?url=${encodeURIComponent(photoURL)}`;
        }
      }

      console.log('Photo URL:', photoURL);

      const userRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userRef);

      const userData = {
        displayName: user.displayName,
        email: user.email,
        photoURL: photoURL,
        credits: userDoc.exists() ? userDoc.data().credits : 100, // Default credits
        totalQuizzesTaken: userDoc.exists() ? userDoc.data().totalQuizzesTaken : 0,
        totalCreditsEarned: userDoc.exists() ? userDoc.data().totalCreditsEarned : 0,
        friends: userDoc.exists() ? userDoc.data().friends : [],
        friendRequests: userDoc.exists() ? userDoc.data().friendRequests : { sent: [], received: [] },
        lastLogin: new Date(),
        createdAt: userDoc.exists() ? userDoc.data().createdAt : new Date(),
        bio: userDoc.exists() ? userDoc.data().bio : '',
      };

      await setDoc(userRef, userData, { merge: true });

      set({ user: { ...user, photoURL } });
    } catch (error: any) {
      console.error('Error during sign in:', error);
      
      // Handle specific error cases
      if (error.code === 'auth/popup-closed-by-user') {
        throw new Error('Sign-in was cancelled. Please try again.');
      } else if (error.code === 'auth/popup-blocked') {
        throw new Error('Pop-up was blocked. Please allow pop-ups for this site and try again.');
      } else if (error.code === 'auth/network-request-failed') {
        throw new Error('Network error. Please check your connection and try again.');
      } else {
        throw new Error('Sign-in failed. Please try again.');
      }
    }
  },

  signOut: async () => {
    try {
      await firebaseSignOut(auth);
      set({ user: null });
    } catch (error) {
      console.error('Error during sign out:', error);
      throw error;
    }
  },
}));

// Set up auth state listener
onAuthStateChanged(auth, (user) => {
  useAuthStore.getState().setUser(user);
});