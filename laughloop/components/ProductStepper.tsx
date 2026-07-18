type ProductStep =
  | "write"
  | "read-room"
  | "compare"
  | "punch-up"
  | "feedback";

type ProductStepperProps = {
  current: ProductStep;
};

const STEPS: Array<{
  id: ProductStep;
  label: string;
  href: string;
}> = [
  { id: "write", label: "Write", href: "#top" },
  { id: "read-room", label: "Read the room", href: "#results" },
  { id: "compare", label: "Compare", href: "#comparison" },
  { id: "punch-up", label: "Punch up", href: "#punch-up" },
  { id: "feedback", label: "Record reaction", href: "#feedback" },
];

export function ProductStepper({ current }: ProductStepperProps) {
  const currentIndex = STEPS.findIndex(({ id }) => id === current);

  return (
    <nav className="product-stepper" aria-label="LaughLoop progress">
      <ol>
        {STEPS.map((step, index) => (
          <li
            key={step.id}
            className={
              index < currentIndex
                ? "step-complete"
                : index === currentIndex
                  ? "step-current"
                  : undefined
            }
          >
            <a
              href={step.href}
              aria-current={index === currentIndex ? "step" : undefined}
            >
              <span aria-hidden="true">{index + 1}</span>
              {step.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
