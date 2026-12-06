interface TypeBuddyLogoProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export default function TypeBuddyLogo({ size = 'md', className = '' }: TypeBuddyLogoProps) {
  const sizeClass = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
  }[size]

  return (
    <span className={`font-bold tracking-tight ${sizeClass} ${className}`}>
      <span className="text-white">Type</span>
      <span className="text-lime-400">Buddy</span>
    </span>
  )
}
