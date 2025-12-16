"use client"

import { X, Heart, MapPin, Briefcase, GraduationCap, Info, BookOpen, Ruler, UtensilsCrossed, IndianRupee } from "lucide-react"

interface SwipeCardProps {
    profile: {
        _id: string
        Name?: string
        Age: number
        Gender: string
        Caste?: string
        Sect?: string
        Religion?: string
        State?: string
        City?: string
        Education?: string
        Occupation?: string
        Marital_Status?: string
        About?: string
        Partner_Preference?: string
        similarity?: number
        // New fields
        Height?: number
        Diet?: string
        Income?: string
        Mother_Tongue?: string
    }
    onLike: () => void
    onDislike: () => void
    onViewDetails: () => void
    isAnimating?: "left" | "right" | null
}

export default function SwipeCard({ profile, onLike, onDislike, onViewDetails, isAnimating }: SwipeCardProps) {
    const animationClass = isAnimating === "left"
        ? "animate-swipe-left"
        : isAnimating === "right"
            ? "animate-swipe-right"
            : "animate-card-enter"

    // Debug log to see what data we're receiving
    console.log("[SwipeCard] Profile data:", profile)

    return (
        <div className={`w-full max-w-md mx-auto ${animationClass}`}>
            {/* Main Card */}
            <div className="profile-card overflow-hidden">
                {/* Profile Image Placeholder */}
                <div className="relative aspect-[3/4] bg-gradient-to-b from-muted to-muted/50 flex items-center justify-center">
                    <div className="text-8xl">
                        {profile.Gender === "Male" ? "👨" : "👩"}
                    </div>

                    {/* Similarity Badge */}
                    {profile.similarity !== undefined && profile.similarity > 0 && (
                        <div className="absolute top-4 right-4 px-3 py-1 bg-primary text-primary-foreground text-sm font-medium">
                            {Math.round(profile.similarity * 100)}% Match
                        </div>
                    )}

                    {/* Gender Badge */}
                    <div className="absolute top-4 left-4 px-3 py-1 bg-accent text-accent-foreground text-sm font-medium">
                        {profile.Gender}
                    </div>

                    {/* Gradient Overlay */}
                    <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent" />

                    {/* Basic Info Overlay */}
                    <div className="absolute bottom-0 left-0 right-0 p-6 text-white space-y-2">
                        <h2 className="text-3xl font-bold">
                            {profile.Name ? `${profile.Name}, ` : ""}{profile.Age} yrs
                        </h2>

                        {/* Religion & Caste */}
                        <div className="flex items-center gap-2 text-white/90 text-lg">
                            {profile.Religion && <span>{profile.Religion}</span>}
                            {profile.Religion && profile.Caste && <span>•</span>}
                            {profile.Caste && <span>{profile.Caste}</span>}
                        </div>

                        {/* Location */}
                        {profile.State && (
                            <div className="flex items-center gap-1 text-white/80">
                                <MapPin className="w-4 h-4" />
                                <span>{profile.City ? `${profile.City}, ` : ""}{profile.State}</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Details Section */}
                <div className="p-6 space-y-4">
                    {/* Quick Info Tags */}
                    <div className="flex flex-wrap gap-2">
                        {profile.Marital_Status && (
                            <span className="px-3 py-1 bg-muted text-sm font-medium">
                                {profile.Marital_Status}
                            </span>
                        )}
                        {profile.Religion && (
                            <span className="px-3 py-1 bg-muted text-sm flex items-center gap-1">
                                <BookOpen className="w-3 h-3" />
                                {profile.Religion}
                            </span>
                        )}
                        {profile.Caste && (
                            <span className="px-3 py-1 bg-primary/10 text-primary text-sm font-medium">
                                {profile.Caste}
                            </span>
                        )}
                    </div>

                    {/* Education & Occupation */}
                    <div className="flex flex-wrap gap-2">
                        {profile.Education && (
                            <span className="px-3 py-1 bg-muted text-sm flex items-center gap-1">
                                <GraduationCap className="w-3 h-3" />
                                {profile.Education}
                            </span>
                        )}
                        {profile.Occupation && (
                            <span className="px-3 py-1 bg-muted text-sm flex items-center gap-1">
                                <Briefcase className="w-3 h-3" />
                                {profile.Occupation}
                            </span>
                        )}
                    </div>

                    {/* Height, Diet, Income */}
                    <div className="flex flex-wrap gap-2">
                        {profile.Height && (
                            <span className="px-3 py-1 bg-accent/10 text-accent text-sm flex items-center gap-1">
                                <Ruler className="w-3 h-3" />
                                {Math.floor(profile.Height / 30.48)}'{Math.round((profile.Height % 30.48) / 2.54)}"
                            </span>
                        )}
                        {profile.Diet && (
                            <span className="px-3 py-1 bg-muted text-sm flex items-center gap-1">
                                <UtensilsCrossed className="w-3 h-3" />
                                {profile.Diet}
                            </span>
                        )}
                        {profile.Income && (
                            <span className="px-3 py-1 bg-muted text-sm flex items-center gap-1">
                                <IndianRupee className="w-3 h-3" />
                                {profile.Income}
                            </span>
                        )}
                    </div>

                    {/* About */}
                    {profile.About && (
                        <div className="pt-2 border-t border-border">
                            <p className="text-muted-foreground text-sm line-clamp-3">
                                "{profile.About}"
                            </p>
                        </div>
                    )}

                    {/* View More */}
                    <button
                        onClick={onViewDetails}
                        className="w-full py-3 text-center text-sm text-accent hover:bg-accent/5 transition-smooth flex items-center justify-center gap-2 border border-border"
                    >
                        <Info className="w-4 h-4" />
                        View Full Profile
                    </button>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-center gap-8 mt-8">
                <button
                    onClick={onDislike}
                    className="btn-dislike"
                    aria-label="Dislike"
                >
                    <X className="w-8 h-8" />
                </button>
                <button
                    onClick={onLike}
                    className="btn-like"
                    aria-label="Like"
                >
                    <Heart className="w-8 h-8" />
                </button>
            </div>
        </div>
    )
}
