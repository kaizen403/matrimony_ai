"use client"

import { useState } from "react"
import { ChevronDown, Filter, X } from "lucide-react"
import ProfileDetail from "./profile-detail"

interface ProfileDropdownProps {
  profiles: any[]
  selectedProfiles: string[]
  onSelectionChange: (profileIds: string[]) => void
  maxSelection?: number
}

export default function ProfileDropdown({
  profiles,
  selectedProfiles,
  onSelectionChange,
  maxSelection = 3,
}: ProfileDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)

  const handleToggleProfile = (profileId: string) => {
    if (selectedProfiles.includes(profileId)) {
      onSelectionChange(selectedProfiles.filter((id) => id !== profileId))
    } else {
      if (selectedProfiles.length < maxSelection) {
        onSelectionChange([...selectedProfiles, profileId])
      }
    }
  }

  const handleClearAll = () => {
    onSelectionChange([])
  }

  return (
    <div className="space-y-3">
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 border border-border/50 hover:border-accent/30 transition-smooth"
      >
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-accent" />
          <span className="text-sm font-medium text-foreground">
            All Filtered Profiles ({profiles.length})
          </span>
          {selectedProfiles.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-accent/20 text-accent">
              {selectedProfiles.length} selected
            </span>
          )}
        </div>
        <ChevronDown className={`w-4 h-4 text-accent transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {/* Selected Profiles Summary */}
      {selectedProfiles.length > 0 && (
        <div className="flex items-center justify-between p-3 rounded-lg bg-accent/5 border border-accent/20">
          <span className="text-sm text-foreground/80">
            Selected: {selectedProfiles.length}/{maxSelection}
          </span>
          <button
            onClick={handleClearAll}
            className="flex items-center gap-1 px-2 py-1 rounded-md bg-accent/10 hover:bg-accent/20 text-xs font-medium text-accent transition-smooth"
          >
            <X className="w-3 h-3" />
            Clear All
          </button>
        </div>
      )}

      {/* Dropdown Content */}
      {isOpen && (
        <div className="space-y-3 max-h-[600px] overflow-y-auto p-3 rounded-lg border border-border bg-card/30 animate-fadeIn">
          {profiles.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">No profiles to display</p>
          ) : (
            <>
              <div className="flex items-center justify-between pb-2 border-b border-border/50">
                <p className="text-xs text-muted-foreground">Click on profiles to select (max {maxSelection})</p>
                <p className="text-xs font-medium text-accent">
                  {selectedProfiles.length}/{maxSelection} selected
                </p>
              </div>

              <div className="space-y-3">
                {profiles.map((profile, idx) => (
                  <ProfileDetail
                    key={profile._id}
                    profile={profile}
                    onSelect={handleToggleProfile}
                    isSelected={selectedProfiles.includes(profile._id)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
