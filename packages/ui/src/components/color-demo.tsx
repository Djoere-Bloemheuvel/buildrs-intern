import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './card';
import { Badge } from './badge';
import { Button } from './button';

export function ColorDemo() {
  return (
    <div className="p-8 space-y-8">
      <div>
        <h2 className="text-2xl font-bold mb-4">Design System Color Palette</h2>
        <p className="text-muted-foreground mb-6">
          Verbeterde light mode met zachte off-white achtergronden en donkere dark mode
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Background Demo */}
        <Card>
          <CardHeader>
            <CardTitle>Backgrounds</CardTitle>
            <CardDescription>Achtergrond hiërarchie</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="bg-background border p-3 rounded">
              <p className="text-sm">Main background (98% wit)</p>
            </div>
            <div className="bg-card border p-3 rounded">
              <p className="text-sm">Card background (100% wit)</p>
            </div>
            <div className="bg-muted p-3 rounded">
              <p className="text-sm">Muted background (94% grijs)</p>
            </div>
            <div className="bg-secondary p-3 rounded">
              <p className="text-sm">Secondary background (94% grijs)</p>
            </div>
          </CardContent>
        </Card>

        {/* Text Hierarchy */}
        <Card>
          <CardHeader>
            <CardTitle>Text Hierarchy</CardTitle>
            <CardDescription>Tekst contrast en leesbaarheid</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-foreground font-semibold">Primary text (3.9% donker)</p>
            <p className="text-muted-foreground">Muted text (45.1% grijs)</p>
            <p className="text-secondary-foreground">Secondary text</p>
            <p className="text-neutral-800">Custom neutral-800</p>
            <p className="text-neutral-300">Custom neutral-300</p>
          </CardContent>
        </Card>

        {/* Interactive Elements */}
        <Card>
          <CardHeader>
            <CardTitle>Interactive Elements</CardTitle>
            <CardDescription>Buttons en badges</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button size="sm">Primary</Button>
              <Button variant="secondary" size="sm">Secondary</Button>
              <Button variant="outline" size="sm">Outline</Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge>Default</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="success">Success</Badge>
              <Badge variant="warning">Warning</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Borders and Inputs */}
        <Card>
          <CardHeader>
            <CardTitle>Borders & Inputs</CardTitle>
            <CardDescription>Subtiele grenzen</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="border p-3 rounded">
              <p className="text-sm">Border (88% grijs - zichtbaarder)</p>
            </div>
            <div className="bg-input border p-3 rounded">
              <p className="text-sm">Input background (96% grijs)</p>
            </div>
          </CardContent>
        </Card>

        {/* Custom Neutrals */}
        <Card>
          <CardHeader>
            <CardTitle>Custom Neutrals</CardTitle>
            <CardDescription>Extra grijstinten</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="bg-neutral-50 border p-2 rounded text-xs">neutral-50</div>
            <div className="bg-neutral-100 border p-2 rounded text-xs">neutral-100</div>
            <div className="bg-neutral-200 border p-2 rounded text-xs">neutral-200</div>
            <div className="bg-neutral-300 border p-2 rounded text-xs">neutral-300</div>
          </CardContent>
        </Card>

        {/* Dark Mode Preview */}
        <Card>
          <CardHeader>
            <CardTitle>Dark Mode</CardTitle>
            <CardDescription>Custom #101012 background</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="dark bg-background text-foreground p-4 rounded border">
              <p className="text-sm mb-2">Dark mode preview</p>
              <p className="text-muted-foreground text-xs">
                Met #101012 als achtergrond voor betere oog-ergonomie
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
