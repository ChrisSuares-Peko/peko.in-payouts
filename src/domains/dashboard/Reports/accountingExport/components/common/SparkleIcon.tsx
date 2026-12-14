interface SparkleIconProps {
    className?: string;
    size?: number;
}

const SparkleIcon = ({ className = '', size = 12 }: SparkleIconProps) => (
    <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="currentColor"
        className={className}
    >
        <path d="M8 0l1.76 6.24L16 8l-6.24 1.76L8 16l-1.76-6.24L0 8l6.24-1.76z" />
    </svg>
);

export default SparkleIcon;
