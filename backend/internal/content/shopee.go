package content

import (
	"errors"
	"net/url"
	"regexp"
	"slices"
	"strings"

	"github.com/No-Void-Minds/nvm-company-profile/backend/internal/db/sqlc"
)

// ShopeeHost is the only host a Shopee buy link may point to (FR-136).
const ShopeeHost = "shopee.co.id"

const maxLinkLength = 2048

// Buy channels (FR-150). Shopee stays the default and the fallback.
const (
	ChannelShopee  = "shopee"
	ChannelShopify = "shopify"
)

// ValidateShopeeURL accepts an empty value (no link) or an https link on shopee.co.id.
// The link is stored as typed: collection links need their ?shopCollection= query.
func ValidateShopeeURL(raw string) error {
	return validateStoreURL(raw, ShopeeHost)
}

// ValidateShopifyURL checks a Shopify link against shopify_host at the time it is saved (FR-152).
// Links saved under an earlier host stay as they are.
func ValidateShopifyURL(raw, host string) error {
	return validateStoreURL(raw, host)
}

func validateStoreURL(raw, host string) error {
	if raw == "" {
		return nil
	}
	if len(raw) > maxLinkLength {
		return errors.New("link terlalu panjang")
	}
	// Browsers read a backslash as a slash, Go does not, so the two could see different hosts
	if strings.ContainsAny(raw, "\\ \t\r\n") {
		return errors.New("link tidak boleh memuat spasi atau backslash")
	}
	for _, r := range raw {
		if r < 0x20 || r == 0x7f {
			return errors.New("link memuat karakter kontrol")
		}
	}
	u, err := url.Parse(raw)
	if err != nil {
		return errors.New("link tidak bisa dibaca")
	}
	if u.Scheme != "https" {
		return errors.New("link harus diawali https://")
	}
	if u.User != nil || u.Host != host {
		return errors.New("link harus ke " + host)
	}
	return nil
}

var hostPattern = regexp.MustCompile(`^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$`)

// ValidHost accepts a bare lowercase domain such as novoidminds.id, without scheme, port, or path.
func ValidHost(host string) bool {
	return len(host) <= 253 && hostPattern.MatchString(host)
}

// CleanGenders keeps men and women in that order, and reports false for anything else or nothing.
func CleanGenders(in []string) ([]string, bool) {
	for _, g := range in {
		if g != "men" && g != "women" {
			return nil, false
		}
	}
	out := []string{}
	for _, g := range []string{"men", "women"} {
		if slices.Contains(in, g) {
			out = append(out, g)
		}
	}
	return out, len(out) > 0
}

type TechLink struct {
	Fit     *string `json:"fit"`
	URL     string  `json:"url"`
	Channel string  `json:"channel"`
}

// Tech is a tech row with its buy links, in fit order.
type Tech struct {
	sqlc.ListTechsByLangRow
	Links []TechLink `json:"links"`
}

func NewTechs(rows []sqlc.ListTechsByLangRow, links []sqlc.TechLink) []Tech {
	byTech := map[string][]TechLink{}
	for _, l := range links {
		byTech[l.TechKey] = append(byTech[l.TechKey], TechLink{Fit: l.Fit, URL: l.Url, Channel: l.Channel})
	}
	out := make([]Tech, len(rows))
	for i, r := range rows {
		out[i] = Tech{ListTechsByLangRow: r, Links: byTech[r.Key]}
		if out[i].Links == nil {
			out[i].Links = []TechLink{}
		}
	}
	return out
}

// BuyLinks keeps one link per fit for the public site (FR-153): the Shopify one when the switch
// says shopify and it exists, otherwise Shopee. A fit with neither has no entry.
func BuyLinks(links []TechLink, channel string) []TechLink {
	out := []TechLink{}
	for _, l := range links {
		if l.Channel == ChannelShopee || (channel == ChannelShopify && l.Channel == ChannelShopify) {
			if i := slices.IndexFunc(out, func(o TechLink) bool { return SameFit(o.Fit, l.Fit) }); i < 0 {
				out = append(out, l)
			} else if l.Channel == ChannelShopify {
				out[i] = l
			}
		}
	}
	return out
}

// SameFit treats two nil fits (a tech without cuts) as the same fit.
func SameFit(a, b *string) bool {
	return (a == nil && b == nil) || (a != nil && b != nil && *a == *b)
}

// Collab is what the public site gets: one buy link chosen by the switch, like BuyLinks.
type Collab struct {
	Key       string   `json:"key"`
	Name      string   `json:"name"`
	Available bool     `json:"available"`
	Sort      int32    `json:"sort"`
	Genders   []string `json:"genders"`
	URL       *string  `json:"url"`
	Channel   *string  `json:"channel"`
}

func NewCollab(c sqlc.Collab, channel string) Collab {
	out := Collab{Key: c.Key, Name: c.Name, Available: c.Available, Sort: c.Sort, Genders: c.Genders}
	pick := func(url *string, ch string) {
		if out.URL == nil && url != nil && *url != "" {
			out.URL, out.Channel = url, &ch
		}
	}
	if channel == ChannelShopify {
		pick(c.UrlShopify, ChannelShopify)
	}
	pick(c.Url, ChannelShopee)
	return out
}
