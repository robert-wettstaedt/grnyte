## MODIFIED Requirements

### Requirement: Long values can be read in full

In the web app each value offered in the choice step SHALL show at most two lines and SHALL be expandable in place to its
full text. In both apps values SHALL be stacked one above the other, never side by side.

#### Scenario: A long description

- **WHEN** both descriptions run several paragraphs in the web app
- **THEN** each shows two lines with a control that expands it in place
