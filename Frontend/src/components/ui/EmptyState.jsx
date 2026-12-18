const EmptyState = ({
  title = "Select a Chat",
  description = "Choose a conversation from the sidebar or start a new chat.",
}) => (
  <div className="text-muted-foreground flex items-center justify-center h-full w-full text-center">
    <div className="flex flex-col items-center space-y-3 p-6 bg-card/50 rounded-lg shadow-xs">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="h-12 w-12 text-muted-foreground mb-2"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
        />
      </svg>
      <h3 className="text-lg font-medium text-foreground">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-xs">{description}</p>
    </div>
  </div>
);

export default EmptyState;
