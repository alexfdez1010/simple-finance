/**
 * Skill tab content: download SKILL.md / mcp.json and copy connection details.
 * @module components/dashboard/skill-tab
 */

'use client';

import { Card } from '@heroui/react';
import { buttonVariants } from '@heroui/styles';
import { DownloadSimple } from '@phosphor-icons/react';
import { CopyButton } from '@/components/ui/copy-button';
import { cn } from '@/lib/utils';

interface SkillTabProps {
  serverUrl: string;
  mcpJson: string;
}

/**
 * Renders the skill onboarding panel on its dedicated integration page.
 *
 * @param serverUrl - Public URL of the MCP HTTP endpoint
 * @param mcpJson - Pre-rendered mcp.json snippet
 */
export function SkillTab({ serverUrl, mcpJson }: SkillTabProps) {
  return (
    <section aria-label="Agent skill" className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card className="finance-card gap-0 p-0">
          <Card.Header className="p-5 pb-2 sm:p-6 sm:pb-2">
            <Card.Title className="text-[15px] font-semibold tracking-tight">
              Download skill
            </Card.Title>
          </Card.Header>
          <Card.Content className="flex flex-1 flex-col gap-5 p-5 pt-0 sm:p-6 sm:pt-0">
            <p className="text-sm text-muted-foreground">
              Add <code>SKILL.md</code>
              {' to your agent’s skills directory.'}
            </p>
            <a
              href="/api/skill?kind=skill"
              download
              className={cn(
                buttonVariants({ size: 'md', variant: 'primary' }),
                'mt-auto min-h-11 w-fit rounded-xl',
              )}
            >
              <DownloadSimple aria-hidden size={16} />
              Download SKILL.md
            </a>
          </Card.Content>
        </Card>

        <Card className="finance-card gap-0 p-0">
          <Card.Header className="p-5 pb-2 sm:p-6 sm:pb-2">
            <Card.Title className="text-[15px] font-semibold tracking-tight">
              Register MCP server
            </Card.Title>
          </Card.Header>
          <Card.Content className="flex flex-1 flex-col gap-5 p-5 pt-0 sm:p-6 sm:pt-0">
            <p className="text-sm text-muted-foreground">
              Add the server URL, then sign in with OAuth and approve access in
              your browser.
            </p>
            <div className="mt-auto flex flex-wrap items-start gap-2">
              <a
                href="/api/skill?kind=config"
                download
                className={cn(
                  buttonVariants({ size: 'md', variant: 'primary' }),
                  'mt-auto min-h-11 w-fit rounded-xl',
                )}
              >
                <DownloadSimple aria-hidden size={16} />
                Download config
              </a>
              <CopyButton value={mcpJson} label="Copy JSON" />
            </div>
          </Card.Content>
        </Card>
      </div>

      <Card className="finance-card gap-0 p-0">
        <Card.Header className="p-5 pb-2 sm:p-6 sm:pb-2">
          <Card.Title className="text-[15px] font-semibold tracking-tight">
            Connection details
          </Card.Title>
        </Card.Header>
        <Card.Content className="flex flex-col gap-5 p-5 pt-0 sm:p-6 sm:pt-0">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Server URL
            </span>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <code className="break-all text-sm">{serverUrl}</code>
              <CopyButton value={serverUrl} label="Copy URL" />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              mcp.json
            </span>
            <pre className="overflow-x-auto rounded-xl bg-surface-secondary p-4 text-xs leading-relaxed">
              {mcpJson}
            </pre>
          </div>
        </Card.Content>
      </Card>
    </section>
  );
}
