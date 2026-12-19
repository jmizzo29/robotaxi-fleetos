import RoboLogo from '../RoboLogo';
import RoboWordmark from '../RoboWordmark';
import { spacing, typography } from '../../design/roboagentTokens';

export default function AppHeader({ badge, trailing }) {
  return (
    <header className={`flex items-center justify-between gap-3 ${spacing.headerMb}`}>
      <span className="flex min-w-0 items-center gap-2">
        <RoboLogo className="h-7 w-7 shrink-0" title="" />
        <RoboWordmark
          variant="header"
          className="min-w-0 truncate text-[0.92rem]"
          colorClass={typography.wordmarkColor}
        />
      </span>
      <div className="flex shrink-0 items-center gap-2">
        {badge && (
          <p className={typography.screenBadge}>{badge}</p>
        )}
        {trailing}
      </div>
    </header>
  );
}
