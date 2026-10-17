import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IconLogout,
  IconSelector,
  IconSettings,
  IconSparkles,
} from '@tabler/icons-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarMenuButton } from '@/components/ui/sidebar';
import { themeController, type ThemePref } from '../ui/theme.js';
import { signOut as realSignOut } from '../auth.js';
import { m } from '../i18n/index.js';

export interface AccountMenuProps {
  name: string;
  email?: string;
  signOut?: () => Promise<void>;
  onNavigate?: () => void;
  collapsed?: boolean;
}

/** Two letters for the avatar: the name's initials, else the email's first letter. */
export function initials(text: string): string {
  const words = text
    .replace(/@.*/, '')
    .split(/[\s._-]+/)
    .filter(Boolean);
  const letters =
    words.length > 1
      ? words[0][0] + words[1][0]
      : (words[0] ?? '?').slice(0, 2);
  return letters.toLocaleUpperCase();
}

function useThemePref() {
  const [pref, setPref] = useState<ThemePref>(() => themeController.get());
  useEffect(
    () => themeController.subscribe(() => setPref(themeController.get())),
    [],
  );
  return pref;
}

/** Identity and the account's actions are one control: the row opens the menu. */
export function AccountMenu({
  name,
  email,
  signOut = realSignOut,
  onNavigate,
  collapsed,
}: AccountMenuProps) {
  const theme = useThemePref();
  const who = email || name;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <SidebarMenuButton
            size="lg"
            aria-label={m.account_menu()}
            className="data-popup-open:bg-sidebar-accent"
          />
        }
      >
        <Avatar className="size-8 rounded-lg">
          <AvatarFallback className="rounded-lg">
            {initials(who)}
          </AvatarFallback>
        </Avatar>
        <span className="grid flex-1 text-left leading-tight">
          <span className="truncate font-medium">{name}</span>
          <span className="truncate text-xs text-muted-foreground">
            {email ?? m.nav_signed_in()}
          </span>
        </span>
        <IconSelector className="ml-auto" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={collapsed ? 'right' : 'top'}
        align="start"
        className="min-w-60"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-2 py-1.5 font-normal">
            <Avatar className="size-8 rounded-lg">
              <AvatarFallback className="rounded-lg">
                {initials(who)}
              </AvatarFallback>
            </Avatar>
            <span className="grid leading-tight">
              <span className="truncate font-medium">{name}</span>
              {email && (
                <span className="truncate text-xs text-muted-foreground">
                  {email}
                </span>
              )}
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            render={<Link to="/preferences" onClick={onNavigate} />}
          >
            <IconSettings />
            {m.nav_settings()}
          </DropdownMenuItem>
          <DropdownMenuItem
            render={<Link to="/upgrade" onClick={onNavigate} />}
          >
            <IconSparkles />
            {m.plan_upgrade()}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{m.account_appearance()}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={theme}
            onValueChange={(value) => themeController.set(value as ThemePref)}
          >
            <DropdownMenuRadioItem value="light">
              {m.theme_light()}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark">
              {m.theme_dark()}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="system">
              {m.theme_system()}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void signOut()}>
          <IconLogout />
          {m.account_sign_out()}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
