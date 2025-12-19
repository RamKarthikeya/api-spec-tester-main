import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Database, CheckCircle2, AlertCircle, Trash2, Clock } from 'lucide-react';
import { TrackedResource } from '@/types/test-session';

interface TrackedResourcesPanelProps {
  resources: TrackedResource[];
}

const statusConfig = {
  created: { color: 'default', icon: CheckCircle2, label: 'Created' },
  updated: { color: 'secondary', icon: Clock, label: 'Updated' },
  deleted: { color: 'outline', icon: Trash2, label: 'Deleted' },
  failed: { color: 'destructive', icon: AlertCircle, label: 'Failed' },
} as const;

export function TrackedResourcesPanel({ resources }: TrackedResourcesPanelProps) {
  if (resources.length === 0) {
    return null;
  }

  return (
    <Card className="border-border/50 bg-card/50">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-primary" />
          <CardTitle className="text-sm">Tracked Resources</CardTitle>
          <Badge variant="outline" className="ml-auto">
            {resources.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[200px]">
          <div className="space-y-2">
            {resources.map((resource) => {
              const config = statusConfig[resource.status];
              const StatusIcon = config.icon;
              
              return (
                <div
                  key={resource.id}
                  className="p-2 rounded-lg bg-secondary/30 border border-border/50 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <code className="text-xs text-primary font-mono">
                      {resource.method} {resource.endpoint}
                    </code>
                    <Badge variant={config.color as any} className="text-xs">
                      <StatusIcon className="h-3 w-3 mr-1" />
                      {config.label}
                    </Badge>
                  </div>
                  {resource.responseId && (
                    <p className="text-xs text-muted-foreground">
                      ID: <span className="font-mono">{String(resource.responseId)}</span>
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {resource.createdAt.toLocaleTimeString()}
                  </p>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
