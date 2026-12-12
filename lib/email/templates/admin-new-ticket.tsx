/* eslint-disable @next/next/no-img-element -- e-mail HTML, not a Next page */
import { ButtonLink, colors, EmailLayout, Heading, InfoBox, Paragraph, SubHeading } from "./layout"

interface Props {
  number: number
  title: string
  description: string
  statusLabel: string
  createdAtLabel: string
  images: string[]
  adminUrl: string
}

export default function AdminNewTicketEmail(props: Props) {
  return (
    <EmailLayout preview={`Supportticket #${props.number}: ${props.title}`}>
      <Heading>
        Supportticket #{props.number}: {props.title}
      </Heading>
      <Paragraph style={{ color: colors.muted, fontSize: 14 }}>
        Aangemaakt op {props.createdAtLabel} via het admin portaal · Status: {props.statusLabel}
      </Paragraph>

      <SubHeading>Beschrijving</SubHeading>
      <InfoBox>
        <div style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{props.description}</div>
      </InfoBox>

      {props.images.length > 0 && (
        <>
          <SubHeading>Foto&apos;s ({props.images.length})</SubHeading>
          {props.images.map((url, index) => (
            <div key={url} style={{ margin: "0 0 12px" }}>
              <a href={url} target="_blank" rel="noopener noreferrer">
                <img
                  src={url}
                  alt={`Foto ${index + 1}`}
                  width={536}
                  style={{ display: "block", width: "100%", maxWidth: 536, height: "auto", borderRadius: 8, border: `1px solid ${colors.border}` }}
                />
              </a>
            </div>
          ))}
        </>
      )}

      <ButtonLink href={props.adminUrl}>Ticket openen</ButtonLink>
    </EmailLayout>
  )
}
