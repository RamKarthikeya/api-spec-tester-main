import { OpenAPISpec, EndpointInfo, HttpMethod } from '@/types/api-testing';
import { GlassCard, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FileJson, Route, Shield, Database } from 'lucide-react';

interface SpecOverviewProps {
  spec: OpenAPISpec;
  endpoints: EndpointInfo[];
}

const methodColors: Record<HttpMethod, 'get' | 'post' | 'put' | 'patch' | 'delete'> = {
  GET: 'get',
  POST: 'post',
  PUT: 'put',
  PATCH: 'patch',
  DELETE: 'delete',
};

export function SpecOverview({ spec, endpoints }: SpecOverviewProps) {
  const methodCounts = endpoints.reduce((acc, e) => {
    acc[e.method] = (acc[e.method] || 0) + 1;
    return acc;
  }, {} as Record<HttpMethod, number>);

  const hasAuth = endpoints.some(e => e.security && e.security.length > 0);

  return (
    <GlassCard className="animate-slide-in">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <FileJson className="h-5 w-5 text-primary" />
          {spec.info.title}
        </CardTitle>
        <CardDescription className="flex items-center gap-4">
          <span>Version: {spec.info.version}</span>
          <span>OpenAPI: {spec.openapi}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {spec.info.description && (
          <p className="text-sm text-muted-foreground">{spec.info.description}</p>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg bg-secondary/50 border border-border/50">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Route className="h-4 w-4" />
              <span className="text-xs uppercase tracking-wider">Endpoints</span>
            </div>
            <div className="text-2xl font-bold text-foreground">{endpoints.length}</div>
          </div>

          <div className="p-4 rounded-lg bg-secondary/50 border border-border/50">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Database className="h-4 w-4" />
              <span className="text-xs uppercase tracking-wider">Schemas</span>
            </div>
            <div className="text-2xl font-bold text-foreground">
              {Object.keys(spec.components?.schemas || {}).length}
            </div>
          </div>

          <div className="p-4 rounded-lg bg-secondary/50 border border-border/50">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Shield className="h-4 w-4" />
              <span className="text-xs uppercase tracking-wider">Auth</span>
            </div>
            <div className="text-2xl font-bold text-foreground">
              {hasAuth ? 'Yes' : 'No'}
            </div>
          </div>

          <div className="p-4 rounded-lg bg-secondary/50 border border-border/50">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <span className="text-xs uppercase tracking-wider">Methods</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {Object.entries(methodCounts).map(([method, count]) => (
                <Badge key={method} variant={methodColors[method as HttpMethod]} className="text-xs">
                  {method}: {count}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-medium text-foreground mb-3">Discovered Endpoints</h4>
          <ScrollArea className="h-[200px] rounded-md border border-border/50 bg-secondary/30">
            <div className="p-4 space-y-2">
              {endpoints.map((endpoint, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 p-2 rounded-md hover:bg-secondary/50 transition-colors"
                >
                  <Badge variant={methodColors[endpoint.method]} className="w-16 justify-center">
                    {endpoint.method}
                  </Badge>
                  <code className="font-mono text-sm text-foreground flex-1">{endpoint.path}</code>
                  {endpoint.summary && (
                    <span className="text-xs text-muted-foreground truncate max-w-[200px]">
                      {endpoint.summary}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
      </CardContent>
    </GlassCard>
  );
}
