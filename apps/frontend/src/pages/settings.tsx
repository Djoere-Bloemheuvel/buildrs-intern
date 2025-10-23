import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Input, Label } from '@newbuildrs/ui';
import { Settings, User, Shield, Bell, Palette, Database } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function SettingsPage() {
  const { session, signOut } = useAuth();
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account preferences and application settings
        </p>
      </div>

      {/* Settings Categories */}
      <div className="grid gap-6">
        {/* Profile Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center space-x-2">
              <User className="h-5 w-5" />
              <CardTitle>Account Profile</CardTitle>
            </div>
            <CardDescription>
              Manage your account information, security settings, and preferences
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-xl">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="fullName">Full name</Label>
                  <Input id="fullName" value={session?.user.fullName || ''} disabled />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" value={session?.user.email || ''} disabled />
                </div>
              </div>
              <div>
                <Button variant="outline" onClick={() => signOut()}>Sign out</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Application Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center space-x-2">
              <Settings className="h-5 w-5" />
              <CardTitle>Application Settings</CardTitle>
            </div>
            <CardDescription>
              Configure application preferences and behavior
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Notifications</div>
                <div className="text-sm text-muted-foreground">
                  Configure email and browser notifications
                </div>
              </div>
              <Button variant="outline">
                <Bell className="mr-2 h-4 w-4" />
                Configure
              </Button>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Theme Preferences</div>
                <div className="text-sm text-muted-foreground">
                  Theme is managed in the top navigation bar
                </div>
              </div>
              <Button variant="outline">
                <Palette className="mr-2 h-4 w-4" />
                Use Theme Toggle
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Database Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center space-x-2">
              <Database className="h-5 w-5" />
              <CardTitle>Database</CardTitle>
            </div>
            <CardDescription>
              Configure database settings and connections
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Database Status</div>
                <div className="text-sm text-muted-foreground">
                  Current connection status
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <div className="h-2 w-2 rounded-full bg-green-500"></div>
                <span className="text-sm text-green-600">Connected</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Backup Settings</div>
                <div className="text-sm text-muted-foreground">
                  Configure automatic backups
                </div>
              </div>
              <Button variant="outline">Configure</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
