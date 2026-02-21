"use client"

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { LoginForm } from "@/components/auth/LoginForm"
import { SignupForm } from "@/components/auth/SignupForm"
import { BrandingPanel } from "@/components/auth/BrandingPanel"

export default function AuthPage() {
  return (
    <div className="min-h-screen flex">
      {/* Branding panel -- hidden on mobile, visible on lg+ */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-purple-900/30 via-background to-background items-center justify-center">
        <BrandingPanel />
      </div>

      {/* Form panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <Tabs defaultValue="login">
            <TabsList className="grid w-full grid-cols-2 mb-8">
              <TabsTrigger value="login">Log In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <LoginForm />
            </TabsContent>
            <TabsContent value="signup">
              <SignupForm />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
