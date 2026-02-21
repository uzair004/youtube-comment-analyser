"use client"

import { useState, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { LoginForm } from "@/components/auth/LoginForm"
import { SignupForm } from "@/components/auth/SignupForm"
import { BrandingPanel } from "@/components/auth/BrandingPanel"

function AuthPageContent() {
  const searchParams = useSearchParams()
  const rawReturnTo = searchParams.get("returnTo") || "/"
  // Validate returnTo: must start with / and not start with // (open redirect prevention)
  const returnTo =
    rawReturnTo.startsWith("/") && !rawReturnTo.startsWith("//")
      ? rawReturnTo
      : "/"

  const [activeTab, setActiveTab] = useState("login")
  const [signupEmail, setSignupEmail] = useState("")
  const [showBanner, setShowBanner] = useState(false)

  function handleSignupSuccess(email: string) {
    setSignupEmail(email)
    setShowBanner(true)
    setActiveTab("login")
  }

  return (
    <div className="min-h-screen flex">
      {/* Branding panel -- hidden on mobile, visible on lg+ */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-purple-900/30 via-background to-background items-center justify-center">
        <BrandingPanel />
      </div>

      {/* Form panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <Tabs
            value={activeTab}
            onValueChange={(v) => {
              setActiveTab(v)
              setShowBanner(false)
            }}
          >
            <TabsList className="grid w-full grid-cols-2 mb-8">
              <TabsTrigger value="login">Log In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <LoginForm
                returnTo={returnTo}
                initialEmail={signupEmail}
                showSuccessBanner={showBanner}
              />
            </TabsContent>
            <TabsContent value="signup">
              <SignupForm onSuccess={handleSignupSuccess} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}

export default function AuthPage() {
  return (
    <Suspense>
      <AuthPageContent />
    </Suspense>
  )
}
