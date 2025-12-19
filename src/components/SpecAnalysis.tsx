import { OpenAPISpec, EndpointInfo, HttpMethod } from '@/types/api-testing';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Server, 
  Route, 
  Shield, 
  Database, 
  Code2,
  Lock,
  Globe
} from 'lucide-react';

interface SpecAnalysisProps {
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

export function SpecAnalysis({ spec, endpoints }: SpecAnalysisProps) {
  const methodCounts = endpoints.reduce((acc, e) => {
    acc[e.method] = (acc[e.method] || 0) + 1;
    return acc;
  }, {} as Record<HttpMethod, number>);

  const hasAuth = endpoints.some(e => e.security && e.security.length > 0);
  const schemaCount = Object.keys(spec.components?.schemas || {}).length;
  const uniquePaths = new Set(endpoints.map(e => e.path)).size;

  return (
    <div className="space-y-4 animate-slide-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Server className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">{spec.info.title}</h2>
            <Badge variant="outline" className="text-xs">v{spec.info.version}</Badge>
          </div>
          {(spec as any).servers?.[0]?.url && (
            <p className="text-xs text-muted-foreground font-mono">{(spec as any).servers[0].url}</p>
          )}
        </div>
        <Badge variant="secondary" className="text-xs">OpenAPI {spec.openapi}</Badge>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard icon={Route} label="Endpoints" value={endpoints.length} />
        <StatCard icon={Code2} label="Paths" value={uniquePaths} />
        <StatCard icon={Database} label="Schemas" value={schemaCount} />
        <StatCard 
          icon={hasAuth ? Lock : Globe} 
          label="Auth" 
          value={hasAuth ? 'Protected' : 'Public'} 
          highlight={hasAuth}
        />
      </div>

      {/* Methods Summary */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(methodCounts).map(([method, count]) => (
          <div
            key={method}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary/50 border border-border/50"
          >
            <Badge variant={methodColors[method as HttpMethod]} className="text-xs">
              {method}
            </Badge>
            <span className="text-sm font-medium text-foreground">{count}</span>
          </div>
        ))}
      </div>

      {/* Endpoints List */}
      <div className="rounded-lg border border-border/50 bg-card/30 overflow-hidden">
        <div className="px-3 py-2 border-b border-border/50 bg-secondary/30">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Available Endpoints
          </span>
        </div>
        <ScrollArea className="h-[180px]">
          <div className="divide-y divide-border/30">
            {endpoints.map((endpoint, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 px-3 py-2 hover:bg-secondary/30 transition-colors"
              >
                <Badge variant={methodColors[endpoint.method]} className="w-14 justify-center text-xs">
                  {endpoint.method}
                </Badge>
                <code className="font-mono text-xs text-foreground flex-1 truncate">
                  {endpoint.path}
                </code>
                {endpoint.security && endpoint.security.length > 0 && (
                  <Lock className="h-3 w-3 text-muted-foreground" />
                )}
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  highlight?: boolean;
}

function StatCard({ icon: Icon, label, value, highlight }: StatCardProps) {
  return (
    <div className="p-3 rounded-lg bg-secondary/40 border border-border/40">
      <div className="flex items-center gap-2 text-muted-foreground mb-1">
        <Icon className="h-3.5 w-3.5" />
        <span className="text-[10px] uppercase tracking-wider">{label}</span>
      </div>
      <div className={`text-lg font-semibold ${highlight ? 'text-primary' : 'text-foreground'}`}>
        {value}
      </div>
    </div>
  );
}
