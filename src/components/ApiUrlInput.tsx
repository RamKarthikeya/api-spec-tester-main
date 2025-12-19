import { useState } from 'react';
import { Search, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { GlassCard, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { fetchOpenAPISpec } from '@/lib/openapi-fetcher';
import { OpenAPISpec } from '@/types/api-testing';

interface ApiUrlInputProps {
  onSpecFetched: (spec: OpenAPISpec, baseUrl: string) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

export function ApiUrlInput({ onSpecFetched, isLoading, setIsLoading }: ApiUrlInputProps) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleFetch = async () => {
    if (!url.trim()) {
      setError('Please enter a valid API URL');
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccess(false);

    const result = await fetchOpenAPISpec(url.trim());

    if (result.success && result.spec) {
      setSuccess(true);
      onSpecFetched(result.spec, url.trim());
    } else {
      setError(result.error || 'Failed to fetch OpenAPI spec');
    }

    setIsLoading(false);
  };

  return (
    <GlassCard className="animate-slide-in">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <Search className="h-5 w-5 text-primary" />
          FastAPI OpenAPI Fetcher
        </CardTitle>
        <CardDescription>
          Enter the base URL of your FastAPI application to fetch its OpenAPI specification
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Input
              placeholder="https://api.example.com"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setError(null);
                setSuccess(false);
              }}
              onKeyDown={(e) => e.key === 'Enter' && handleFetch()}
              className="h-12 font-mono text-sm bg-secondary/50 border-border/50 focus:border-primary"
            />
            {success && (
              <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-success" />
            )}
          </div>
          <Button
            onClick={handleFetch}
            disabled={isLoading || !url.trim()}
            size="lg"
            className="h-12 px-6"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Fetching...
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                Fetch Spec
              </>
            )}
          </Button>
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-sm">
            <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <p className="mt-4 text-xs text-muted-foreground">
          The system will automatically append <code className="font-mono text-primary">/openapi.json</code> to fetch the specification
        </p>
      </CardContent>
    </GlassCard>
  );
}
