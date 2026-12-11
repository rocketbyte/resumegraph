import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IconDeviceDesktop,
  IconLogout,
  IconMoon,
  IconSelector,
  IconSettings,
  IconSparkles,
  IconSun,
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
import { signOut as realSignOut } from '../auth.js';
import { cn } from '@/lib/utils';
import { RAIL_FADE } from './shellStyles.js';
import { m } from '../i18n/index.js';
import { initials } from '@/lib/initials';
import { themeController, type ThemePref } from '@/lib/theme';

export interface AccountMenuProps {
  name: string;
  email?: string;
  signOut?: () => Promise<void>;
  onNavigate?: () => void;
  collapsed?: boolean;
}

/* The three appearances as one segmented row of icons; each keeps its name for
   readers and as a tooltip. */
const APPEARANCES = [
  { value: 'light', label: m.theme_light, icon: IconSun },
  { value: 'dark', label: m.theme_dark, icon: IconMoon },
  { value: 'system', label: m.theme_system, icon: IconDeviceDesktop },
] as const;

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
            className="gap-3 rounded-(--radius-md) px-1.5 hover:bg-(--color-surface-3) data-popup-open:bg-(--color-surface-3) group-data-[collapsible=icon]:size-auto! group-data-[collapsible=icon]:h-12! group-data-[collapsible=icon]:w-full! group-data-[collapsible=icon]:px-1.5! group-data-[collapsible=icon]:py-0! [&>span:last-child]:text-clip"
          />
        }
      >
        <Avatar className="size-8 rounded-lg">
          <AvatarFallback className="rounded-lg bg-(--color-brand) font-semibold text-(--color-on-brand)">
            {initials(who)}
          </AvatarFallback>
        </Avatar>
        <span className={cn('grid flex-1 text-left leading-tight', RAIL_FADE)}>
          <span className="truncate font-medium">{name}</span>
          <span className="truncate text-xs text-muted-foreground">
            {email ?? m.nav_signed_in()}
          </span>
        </span>
        <IconSelector className={cn('ml-auto', RAIL_FADE)} />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={collapsed ? 'right' : 'top'}
        align="start"
        className="min-w-60"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-2 py-1.5 font-normal">
            <Avatar className="size-8 rounded-lg">
              <AvatarFallback className="rounded-lg bg-(--color-brand) font-semibold text-(--color-on-brand)">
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
        <DropdownMenuGroup className="flex items-center justify-between gap-2 pe-1">
          <DropdownMenuLabel>{m.account_appearance()}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={theme}
            onValueChange={(value) => themeController.set(value as ThemePref)}
            className="flex gap-0.5 rounded-(--radius-md) bg-(--color-surface-2) p-0.5"
          >
            {APPEARANCES.map(({ value, label, icon: Icon }) => (
              <DropdownMenuRadioItem
                key={value}
                value={value}
                aria-label={label()}
                title={label()}
                className="size-7 justify-center rounded-(--radius-sm) p-0 text-(--color-text-muted) data-checked:bg-(--color-surface) data-checked:text-(--color-text) data-checked:shadow-(--shadow-sm) [&>[data-slot=dropdown-menu-radio-item-indicator]]:hidden"
              >
                <Icon aria-hidden />
              </DropdownMenuRadioItem>
            ))}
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
