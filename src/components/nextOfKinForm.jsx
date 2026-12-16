import React from "react";
import { Container, Form as FormWrapper } from "react-bootstrap";
import Joi from "joi-browser";
import { trackPromise } from "react-promise-tracker";
import { toast } from "react-toastify";
import Form from "./common/form";
import { updateNextOfKin } from "../services/userService";

class NextOfKinForm extends Form {
  state = {
    data: { nextOfKin: "", backup1: "", backup2: "" },
    errors: {},
  };

  schema = {
    nextOfKin: Joi.string().email({ minDomainSegments: 2 }).label("Main contact"),
    backup1: Joi.string().email({ minDomainSegments: 2 }).label("Second contact"),
    backup2: Joi.string().email({ minDomainSegments: 2 }).label("Third contact"),
  };

  async doSubmit() {
    try {
      const { nextOfKin, backup1, backup2 } = this.state.data;
      await trackPromise(updateNextOfKin({ nextOfKin, backup1, backup2 }));

      localStorage.setItem("nextOfKins", true);
      toast.success("Trusted contacts saved");
      this.props.history.push("/");
    } catch (ex) {
      if (ex.response && ex.response.status === 400) {
        const errors = { ...this.state.errors };
        errors.nextOfKin = ex.response.data;
        this.setState({ errors });
      } else {
        this.handleException(ex);
      }
    }
  }

  handleException(err) {
    if (err.response && err.response.data === "Please log in again") {
      toast.error(err.response.data);
      localStorage.removeItem("username");
      setTimeout(() => {
        window.location = "/login";
      }, 300);
      return;
    }

    toast.error((err.response && err.response.data) || "Could not save trusted contacts");
  }

  render() {
    return (
      <Container className="mt-5">
        <div className="nextofkin-header">
          <h2 className="nextofkin-title">Trusted contacts</h2>
          <p className="nextofkin-subtitle">
            Add 3 people we can notify if you go inactive.
          </p>
        </div>

        <div className="nextofkin-container">
          <div className="nextofkin-section">
            <div className="section-header">
              <h4 className="section-title">Add your trusted contacts</h4>
              <p className="section-description">
                If you don&apos;t open Sanwo for 60 days, we&apos;ll email these 3 people a
                list of your unsettled records (who owes you and who you owe), so nothing
                gets lost. They can&apos;t sign in or see anything else.
              </p>
            </div>

            <FormWrapper onSubmit={this.handleSubmit} className="nextofkin-form">
              <div className="form-section">
                <h5 className="form-section-title">Trusted contacts</h5>
                {this.renderInput("Main contact", "nextOfKin", "Email address", "email")}
                {this.renderInput("Second contact", "backup1", "Email address", "email")}
                {this.renderInput("Third contact", "backup2", "Email address", "email")}
              </div>

              <div className="form-actions">
                {this.renderButton("Save trusted contacts")}
              </div>
            </FormWrapper>
          </div>
        </div>
      </Container>
    );
  }
}

export default NextOfKinForm;
