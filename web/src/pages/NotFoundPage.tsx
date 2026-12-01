import { LinkButton, StateMessage } from "../components/ui";

export const NotFoundPage = () => (
  <StateMessage title="Nothing here">
    <LinkButton to="/today" className="mt-2">
      Go to today
    </LinkButton>
  </StateMessage>
);
