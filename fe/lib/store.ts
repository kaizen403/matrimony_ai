import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface UserProfile {
    id: string
    name: string
    age: number
    gender: string
    maritalStatus: string
    caste: string
    sect: string
    religion: string
    state: string
    about: string
    partnerPreference: string
    // New fields
    height?: number
    weight?: number
    complexion?: string
    bodyType?: string
    diet?: string
    smoking?: string
    drinking?: string
    motherTongue?: string
    familyType?: string
    income?: string
}

export interface SearchPreferences {
    minAge: number
    maxAge: number
    caste: string
    religion: string
    states: string[]  // Changed from single state to array
    maritalStatus: string
    diet: string
    minHeight: number
    maxHeight: number
}

interface AppState {
    // User
    user: UserProfile | null
    isOnboarded: boolean

    // Search preferences
    searchPreferences: SearchPreferences

    // Profile queue
    currentProfileIndex: number
    profileQueue: string[]
    likedProfiles: string[]
    dislikedProfiles: string[]
    viewedProfiles: string[]

    // Actions
    setUser: (user: UserProfile) => void
    setOnboarded: (value: boolean) => void
    setSearchPreferences: (prefs: Partial<SearchPreferences>) => void
    addLikedProfile: (profileId: string) => void
    addDislikedProfile: (profileId: string) => void
    setProfileQueue: (profileIds: string[]) => void
    nextProfile: () => void
    clearViewedProfiles: () => void
    resetStore: () => void
    getUserId: () => string | null
}

const defaultSearchPreferences: SearchPreferences = {
    minAge: 21,
    maxAge: 35,
    caste: '',
    religion: '',
    states: [],  // Empty array means any state
    maritalStatus: '',
    diet: '',
    minHeight: 0,
    maxHeight: 0,
}

export const useStore = create<AppState>()(
    persist(
        (set, get) => ({
            // Initial state
            user: null,
            isOnboarded: false,
            searchPreferences: defaultSearchPreferences,
            currentProfileIndex: 0,
            profileQueue: [],
            likedProfiles: [],
            dislikedProfiles: [],
            viewedProfiles: [],

            // Actions
            setUser: (user) => set({ user, isOnboarded: true }),

            setOnboarded: (value) => set({ isOnboarded: value }),

            setSearchPreferences: (prefs) => set((state) => ({
                searchPreferences: { ...state.searchPreferences, ...prefs }
            })),

            addLikedProfile: (profileId) => set((state) => ({
                likedProfiles: state.likedProfiles.includes(profileId)
                    ? state.likedProfiles
                    : [...state.likedProfiles, profileId],
                viewedProfiles: state.viewedProfiles.includes(profileId)
                    ? state.viewedProfiles
                    : [...state.viewedProfiles, profileId],
            })),

            addDislikedProfile: (profileId) => set((state) => ({
                dislikedProfiles: state.dislikedProfiles.includes(profileId)
                    ? state.dislikedProfiles
                    : [...state.dislikedProfiles, profileId],
                viewedProfiles: state.viewedProfiles.includes(profileId)
                    ? state.viewedProfiles
                    : [...state.viewedProfiles, profileId],
            })),

            setProfileQueue: (profileIds) => set({
                profileQueue: profileIds,
                currentProfileIndex: 0
            }),

            nextProfile: () => set((state) => ({
                currentProfileIndex: state.currentProfileIndex + 1
            })),

            clearViewedProfiles: () => set({
                viewedProfiles: [],
                currentProfileIndex: 0,
            }),

            resetStore: () => set({
                user: null,
                isOnboarded: false,
                searchPreferences: defaultSearchPreferences,
                currentProfileIndex: 0,
                profileQueue: [],
                likedProfiles: [],
                dislikedProfiles: [],
                viewedProfiles: [],
            }),

            getUserId: () => {
                const state = get()
                return state.user?.id || localStorage.getItem('matriAI_user_id') || null
            },
        }),
        {
            name: 'matriAI-store',
        }
    )
)

// Helper function to get user ID (for non-hook contexts)
export function getUserId(): string | null {
    const store = useStore.getState()
    return store.user?.id || (typeof window !== 'undefined' ? localStorage.getItem('matriAI_user_id') : null)
}

// Legacy compatibility - keeping old functions
export function getStore() {
    return useStore.getState()
}

export function setUser(user: UserProfile) {
    useStore.getState().setUser(user)
}

export function addLikedProfile(profileId: string) {
    useStore.getState().addLikedProfile(profileId)
}

export function addDislikedProfile(profileId: string) {
    useStore.getState().addDislikedProfile(profileId)
}

export function setProfileQueue(profileIds: string[]) {
    useStore.getState().setProfileQueue(profileIds)
}

export function nextProfile() {
    useStore.getState().nextProfile()
}

export function resetStore() {
    useStore.getState().resetStore()
}

export function setStore(state: Partial<AppState>) {
    // For backward compatibility
    if (state.user) useStore.getState().setUser(state.user)
    if (state.isOnboarded !== undefined) useStore.setState({ isOnboarded: state.isOnboarded })
}
