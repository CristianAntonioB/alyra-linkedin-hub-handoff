// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

declare const Deno: {
  env: {
    get(key: string): string | undefined
  }
}

declare module 'https://deno.land/std@0.224.0/http/server.ts' {
  export function serve(
    handler: (request: Request) => Response | Promise<Response>
  ): void
}

declare module 'https://esm.sh/@supabase/supabase-js@2' {
  import type { SupabaseClient } from '@supabase/supabase-js'

  export function createClient(...args: unknown[]): SupabaseClient<any>
}
