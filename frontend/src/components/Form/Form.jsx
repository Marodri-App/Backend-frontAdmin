import "./Form.css";

export default function Form({ children, onSubmit }) {
  return <form onSubmit={onSubmit} className="form-component">{children}</form>;
}