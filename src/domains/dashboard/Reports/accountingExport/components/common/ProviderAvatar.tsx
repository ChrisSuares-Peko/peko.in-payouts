import { providerMeta } from '../../utils/providers';
import { TILE_CLASS } from '../../utils/ui';

interface ProviderAvatarProps {
    slug: string;
    size?: number;
    muted?: boolean;
}

const ProviderAvatar = ({ slug, size = 44, muted = false }: ProviderAvatarProps) => {
    const meta = providerMeta(slug);
    const style = { width: size, height: size, opacity: muted ? 0.5 : 1 };
    if (meta.logo) {
        return (
            <span
                className={`flex shrink-0 items-center justify-center overflow-hidden ${TILE_CLASS}`}
                style={style}
            >
                <img src={meta.logo} alt="" className="h-full w-full object-contain" />
            </span>
        );
    }
    return (
        <span
            className="flex shrink-0 items-center justify-center rounded-xl font-semibold"
            style={{
                ...style,
                background: meta.background,
                color: meta.color,
                fontSize: size * 0.45,
            }}
            aria-hidden="true"
        >
            {meta.letter}
        </span>
    );
};

export default ProviderAvatar;
