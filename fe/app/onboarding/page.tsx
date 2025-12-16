"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, ArrowLeft, Heart, Check, MapPin, User } from "lucide-react"
import { useStore } from "@/lib/store"

const API_BASE_URL = "http://localhost:8000"

// Dropdown options
const RELIGIONS = ["Hindu", "Muslim", "Christian", "Sikh", "Jain", "Buddhist", "Other"]
const CASTES = ["Brahmin", "Kshatriya", "Vaishya", "Shudra", "Sheikh", "Syed", "Pathan", "Reddy", "Nair", "Nayar", "Other"]
const STATES = ["Andhra Pradesh", "Karnataka", "Tamil Nadu", "Kerala", "Maharashtra", "Gujarat", "Delhi", "Uttar Pradesh", "Rajasthan", "West Bengal", "Punjab", "Telangana", "Other"]
const MARITAL_STATUS = ["Never Married", "Divorced", "Widowed", "Separated"]

interface SampleProfile {
  _id: string
  Age: number
  Gender: string
  Caste?: string
  Sect?: string
  Religion?: string
  State?: string
  City?: string
  Marital_Status?: string
  About?: string
  Education?: string
  Occupation?: string
}

export default function OnboardingPage() {
  const router = useRouter()
  const { isOnboarded, user, setUser, setSearchPreferences } = useStore()

  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sampleProfiles, setSampleProfiles] = useState<SampleProfile[]>([])
  const [selectedProfiles, setSelectedProfiles] = useState<string[]>([])

  // Step 1: Personal Info
  const [formData, setFormData] = useState({
    name: "",
    age: 28,
    gender: "Male",
    maritalStatus: "Never Married",
    caste: "",
    sect: "",
    religion: "Hindu",
    state: "",
    about: "",
    partnerPreference: "",
  })

  // Step 2: Partner Preferences (filters)
  const [preferences, setPreferences] = useState({
    minAge: 21,
    maxAge: 35,
    preferredCaste: "",
    preferredReligion: "",
    preferredStates: [] as string[], // Multi-state selection
    preferredMaritalStatus: "",
    preferredDiet: "",
    minHeight: 0,
    maxHeight: 0,
  })

  // Check if already onboarded
  useEffect(() => {
    if (isOnboarded && user) {
      router.push("/")
    }
  }, [isOnboarded, user, router])

  // Fetch sample profiles when reaching step 3
  useEffect(() => {
    if (step === 3 && sampleProfiles.length === 0) {
      fetchSampleProfiles()
    }
  }, [step])

  const fetchSampleProfiles = async () => {
    setLoading(true)
    setError(null)
    try {
      // Build query with user's preferences from Step 2
      const params = new URLSearchParams()
      params.append("gender", formData.gender) // Match opposite gender
      params.append("top_k", "10")

      // Apply preference filters
      if (preferences.minAge) params.append("min_age", preferences.minAge.toString())
      if (preferences.maxAge) params.append("max_age", preferences.maxAge.toString())
      if (preferences.preferredCaste) params.append("caste", preferences.preferredCaste)
      if (preferences.preferredReligion) params.append("religion", preferences.preferredReligion)
      if (preferences.preferredStates.length > 0) params.append("states", preferences.preferredStates.join(","))
      if (preferences.preferredMaritalStatus) params.append("marital_status", preferences.preferredMaritalStatus)
      if (preferences.preferredDiet) params.append("diet", preferences.preferredDiet)

      console.log("[Onboarding] Fetching profiles with filters:", params.toString())

      const response = await fetch(
        `${API_BASE_URL}/match?${params.toString()}`
      )
      if (response.ok) {
        const data = await response.json()
        setSampleProfiles(data.results || [])
        console.log("[Onboarding] Got", data.results?.length || 0, "filtered profiles")
      } else {
        setError("Could not load profiles. Make sure the backend is running.")
      }
    } catch (err) {
      console.error("Failed to fetch sample profiles:", err)
      setError("Could not connect to server. Make sure backend is running on port 8000.")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handlePreferenceChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setPreferences(prev => ({ ...prev, [name]: value }))
  }

  const toggleProfileSelection = (profileId: string) => {
    setSelectedProfiles(prev =>
      prev.includes(profileId)
        ? prev.filter(id => id !== profileId)
        : [...prev, profileId]
    )
  }

  const handleNext = () => {
    if (step < 3) {
      setStep(step + 1)
    }
  }

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1)
    }
  }

  const handleComplete = async () => {
    setLoading(true)
    setError(null)

    try {
      // Create user in backend - use lowercase field names to match Zod schema
      const payload = {
        name: formData.name || undefined,
        age: Number(formData.age),
        gender: formData.gender,
        maritalStatus: formData.maritalStatus,
        caste: formData.caste || undefined,
        sect: formData.sect || undefined,
        religion: formData.religion || undefined,
        state: formData.state || undefined,
        about: formData.about || undefined,
        partnerPreference: formData.partnerPreference || undefined,
      }

      console.log("[Onboarding] Creating user with payload:", payload)

      const response = await fetch(`${API_BASE_URL}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.error("[Onboarding] Server error:", errorData)
        throw new Error(errorData.error || errorData.detail || `Server error: ${response.status}`)
      }

      const data = await response.json()
      const userId = data.user_id

      console.log("[Onboarding] User created with ID:", userId)

      // Save to Zustand store
      setUser({
        id: userId,
        ...formData,
      })

      // Save search preferences
      setSearchPreferences({
        minAge: preferences.minAge,
        maxAge: preferences.maxAge,
        caste: preferences.preferredCaste,
        religion: preferences.preferredReligion,
        states: preferences.preferredStates,
        maritalStatus: preferences.preferredMaritalStatus,
        diet: preferences.preferredDiet,
        minHeight: preferences.minHeight,
        maxHeight: preferences.maxHeight,
      })

      localStorage.setItem("matriAI_user_id", userId)

      // If profiles were selected, track as likes for learning
      if (selectedProfiles.length > 0) {
        try {
          // Save search profile
          await fetch(`${API_BASE_URL}/search-profile/${userId}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              minAge: preferences.minAge,
              maxAge: preferences.maxAge,
              caste: preferences.preferredCaste || undefined,
              religion: preferences.preferredReligion || undefined,
              states: preferences.preferredStates.length > 0 ? preferences.preferredStates : undefined,
              maritalStatus: preferences.preferredMaritalStatus || undefined,
              diet: preferences.preferredDiet || undefined,
              preferenceText: formData.partnerPreference || undefined,
            }),
          })

          // Track likes for learning
          for (const profileId of selectedProfiles) {
            await fetch(`${API_BASE_URL}/analytics/track`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                viewer_id: userId,
                viewed_profile_id: profileId,
                interaction_type: "like",
                time_spent_seconds: 5,
              }),
            })
          }

          // Trigger learning from likes
          await fetch(`${API_BASE_URL}/search-profile/${userId}/learn`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              likedProfileIds: selectedProfiles,
            }),
          })
        } catch (e) {
          console.warn("Failed to save preferences:", e)
        }
      }

      // Navigate to main app
      router.push("/")
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to complete onboarding"
      console.error("Onboarding error:", err)
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const canProceedStep1 = formData.age >= 18 && formData.gender

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="p-8 flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-primary flex items-center justify-center">
            <Heart className="w-6 h-6 text-primary-foreground" />
          </div>
          <span className="text-2xl font-bold">MatriAI</span>
        </div>
      </header>

      {/* Progress Steps */}
      <div className="flex justify-center gap-4 mb-8">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`progress-step ${s === step ? 'active' : ''} ${s < step ? 'completed' : ''}`}
          />
        ))}
      </div>

      {/* Error Display */}
      {error && (
        <div className="max-w-2xl mx-auto w-full px-8 mb-4">
          <div className="p-4 bg-destructive/10 border border-destructive/30 text-destructive text-sm">
            {error}
          </div>
        </div>
      )}

      {/* Step Content */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-8 pb-8">
        {/* Step 1: Personal Info */}
        {step === 1 && (
          <div className="animate-fadeInUp space-y-8">
            <div className="text-center mb-12">
              <h1 className="text-4xl md:text-5xl mb-4">Tell us about yourself</h1>
              <h2 className="text-muted-foreground">STEP 1 OF 3</h2>
            </div>

            <div className="grid grid-cols-2 gap-6">
              {/* Name - full width */}
              <div className="col-span-2 space-y-2">
                <label className="text-sm font-medium">Your Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter your name"
                  className="w-full px-4 py-3 border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Age</label>
                <input
                  type="number"
                  name="age"
                  value={formData.age}
                  onChange={handleInputChange}
                  min="18"
                  max="80"
                  className="w-full px-4 py-3 border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Gender</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Marital Status</label>
                <select
                  name="maritalStatus"
                  value={formData.maritalStatus}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {MARITAL_STATUS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Religion</label>
                <select
                  name="religion"
                  value={formData.religion}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Select Religion</option>
                  {RELIGIONS.map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Caste</label>
                <select
                  name="caste"
                  value={formData.caste}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Select Caste</option>
                  {CASTES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">State</label>
                <select
                  name="state"
                  value={formData.state}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Select State</option>
                  {STATES.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* About You */}
            <div className="space-y-2">
              <label className="text-sm font-medium">About You (Optional)</label>
              <textarea
                name="about"
                value={formData.about}
                onChange={handleInputChange}
                placeholder="Tell us about yourself, your hobbies, interests..."
                rows={3}
                className="w-full px-4 py-3 border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
            </div>
          </div>
        )}

        {/* Step 2: Partner Preferences */}
        {step === 2 && (
          <div className="animate-fadeInUp space-y-8">
            <div className="text-center mb-12">
              <h1 className="text-4xl md:text-5xl mb-4">What you're looking for</h1>
              <h2 className="text-muted-foreground">STEP 2 OF 3</h2>
            </div>

            {/* Age Range */}
            <div className="space-y-4">
              <label className="text-sm font-medium">Preferred Age Range</label>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <label className="text-xs text-muted-foreground">Min Age</label>
                  <select
                    name="minAge"
                    value={preferences.minAge}
                    onChange={handlePreferenceChange}
                    className="w-full px-4 py-3 border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {Array.from({ length: 43 }, (_, i) => 18 + i).map(age => (
                      <option key={age} value={age}>{age}</option>
                    ))}
                  </select>
                </div>
                <span className="text-muted-foreground mt-6">to</span>
                <div className="flex-1">
                  <label className="text-xs text-muted-foreground">Max Age</label>
                  <select
                    name="maxAge"
                    value={preferences.maxAge}
                    onChange={handlePreferenceChange}
                    className="w-full px-4 py-3 border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {Array.from({ length: 43 }, (_, i) => 18 + i).map(age => (
                      <option key={age} value={age}>{age}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Preferred Religion</label>
                <select
                  name="preferredReligion"
                  value={preferences.preferredReligion}
                  onChange={handlePreferenceChange}
                  className="w-full px-4 py-3 border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Any Religion</option>
                  {RELIGIONS.map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Preferred Caste</label>
                <select
                  name="preferredCaste"
                  value={preferences.preferredCaste}
                  onChange={handlePreferenceChange}
                  className="w-full px-4 py-3 border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Any Caste</option>
                  {CASTES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="col-span-2 space-y-2">
                <label className="text-sm font-medium">Preferred States (select multiple)</label>
                <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto p-2 border border-border bg-card">
                  {STATES.map(state => (
                    <label key={state} className="flex items-center gap-2 cursor-pointer hover:bg-muted p-1">
                      <input
                        type="checkbox"
                        checked={preferences.preferredStates.includes(state)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setPreferences(prev => ({
                              ...prev,
                              preferredStates: [...prev.preferredStates, state]
                            }))
                          } else {
                            setPreferences(prev => ({
                              ...prev,
                              preferredStates: prev.preferredStates.filter(s => s !== state)
                            }))
                          }
                        }}
                        className="w-4 h-4 accent-primary"
                      />
                      <span className="text-sm">{state}</span>
                    </label>
                  ))}
                </div>
                {preferences.preferredStates.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Selected: {preferences.preferredStates.join(", ")}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Preferred Marital Status</label>
                <select
                  name="preferredMaritalStatus"
                  value={preferences.preferredMaritalStatus}
                  onChange={handlePreferenceChange}
                  className="w-full px-4 py-3 border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Any</option>
                  {MARITAL_STATUS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Additional preferences text */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Anything else you're looking for? (Optional)</label>
              <textarea
                name="partnerPreference"
                value={formData.partnerPreference}
                onChange={handleInputChange}
                placeholder="Describe qualities you value - personality, values, lifestyle..."
                rows={3}
                className="w-full px-4 py-3 border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
            </div>
          </div>
        )}

        {/* Step 3: Type Selection */}
        {step === 3 && (
          <div className="animate-fadeInUp space-y-8">
            <div className="text-center mb-8">
              <h1 className="text-4xl md:text-5xl mb-4">Choose your type</h1>
              <h2 className="text-muted-foreground">STEP 3 OF 3</h2>
              <p className="mt-4 text-muted-foreground">
                Select profiles that appeal to you. This helps us learn your preferences.
              </p>
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent animate-spin" />
              </div>
            ) : sampleProfiles.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {sampleProfiles.map((profile) => (
                  <button
                    key={profile._id}
                    onClick={() => toggleProfileSelection(profile._id)}
                    className={`profile-card p-4 text-left transition-all relative ${selectedProfiles.includes(profile._id)
                      ? 'ring-2 ring-primary bg-primary/5'
                      : 'hover:bg-muted/50'
                      }`}
                  >
                    {/* Selection indicator */}
                    {selectedProfiles.includes(profile._id) && (
                      <div className="absolute top-2 right-2 w-6 h-6 bg-primary flex items-center justify-center">
                        <Check className="w-4 h-4 text-primary-foreground" />
                      </div>
                    )}

                    {/* Avatar */}
                    <div className="w-full aspect-square bg-muted mb-3 flex items-center justify-center text-5xl">
                      {profile.Gender === "Male" ? "👨" : "👩"}
                    </div>

                    {/* Profile Info */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-lg">{profile.Age} yrs</span>
                        <span className="text-xs px-2 py-0.5 bg-muted">
                          {profile.Gender}
                        </span>
                      </div>

                      {profile.Religion && (
                        <p className="text-sm font-medium">{profile.Religion}</p>
                      )}

                      {profile.Caste && (
                        <p className="text-sm text-muted-foreground">{profile.Caste}</p>
                      )}

                      {profile.State && (
                        <p className="text-sm text-muted-foreground flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {profile.State}
                        </p>
                      )}

                      {profile.Marital_Status && (
                        <p className="text-xs text-muted-foreground">{profile.Marital_Status}</p>
                      )}

                      {profile.Education && (
                        <p className="text-xs text-muted-foreground truncate">{profile.Education}</p>
                      )}

                      {profile.About && (
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-2 italic">
                          "{profile.About}"
                        </p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <p>No profiles available yet. You can skip this step.</p>
                <p className="text-sm mt-2">Make sure the backend is running on port 8000</p>
              </div>
            )}

            {selectedProfiles.length > 0 && (
              <p className="text-center text-sm text-muted-foreground">
                {selectedProfiles.length} profile{selectedProfiles.length > 1 ? 's' : ''} selected
              </p>
            )}
          </div>
        )}
      </main>

      {/* Footer Navigation */}
      <footer className="p-8 flex justify-between max-w-2xl mx-auto w-full">
        {step > 1 ? (
          <button
            onClick={handleBack}
            className="flex items-center gap-2 px-6 py-3 text-foreground hover:bg-muted transition-smooth"
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </button>
        ) : (
          <div />
        )}

        {step < 3 ? (
          <button
            onClick={handleNext}
            disabled={step === 1 && !canProceedStep1}
            className="btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
            <ArrowRight className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={handleComplete}
            disabled={loading}
            className="btn-primary flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent animate-spin" />
                Creating...
              </>
            ) : (
              <>
                Start Matching
                <Heart className="w-5 h-5" />
              </>
            )}
          </button>
        )}
      </footer>
    </div>
  )
}
