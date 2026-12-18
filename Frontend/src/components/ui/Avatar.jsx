import { cn } from "@/lib/utils";

const normalizeColor = (color) => {
  if (typeof color !== "string") return null;

  if (/^#[0-9a-f]{6}$/i.test(color)) {
    return color;
  }

  if (/^#[0-9a-f]{3}$/i.test(color)) {
    return "#" + [...color.slice(1)]
      .map((channel) => channel.repeat(2))
      .join("");
  }

  return null;
};

const getForeground = (color) => {
  const channels = color
    .slice(1)
    .match(/.{2}/g)
    .map((channel) => parseInt(channel, 16) / 255)
    .map((channel) =>
      channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4
    );

  const luminance =
    channels[0] * 0.2126 +
    channels[1] * 0.7152 +
    channels[2] * 0.0722;

  return luminance > 0.179 ? "#000000" : "#ffffff";
};

const Avatar = ({ avatar, className }) => {
  const color = normalizeColor(avatar?.color);

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-12 shrink-0 items-center justify-center",
        "overflow-hidden rounded-full font-medium",
        "bg-muted text-muted-foreground",
        className
      )}
      style={
        color
          ? {
              backgroundColor: color,
              color: getForeground(color),
            }
          : undefined
      }
    >
      {avatar?.initials || "?"}
    </span>
  );
};

export default Avatar;
