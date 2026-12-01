package httpapi

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"

	"github.com/No-Void-Minds/nvm-company-profile/backend/internal/content"
	"github.com/No-Void-Minds/nvm-company-profile/backend/internal/db/sqlc"
)

const (
	buyChannelKey  = "buy_channel"
	shopifyHostKey = "shopify_host"
	// Used when the setting row is missing, the same value migration 0006 writes (FR-151)
	defaultShopifyHost = "novoidminds.id"
)

type channelValue struct {
	Channel string `json:"channel"`
}

type hostValue struct {
	Host string `json:"host"`
}

// readSetting decodes one site_settings row. A missing row is not an error, the caller
// keeps its default.
func (s *server) readSetting(c *gin.Context, key string, into any) (sqlc.SiteSetting, bool, error) {
	row, err := s.q.GetSetting(c, key)
	if errors.Is(err, pgx.ErrNoRows) {
		return row, false, nil
	}
	if err != nil {
		return row, false, err
	}
	return row, true, json.Unmarshal(row.Value, into)
}

// buyChannel is shopify only when the admin chose it, anything else falls back to Shopee (FR-150).
func (s *server) buyChannel(c *gin.Context) (string, error) {
	var v channelValue
	if _, _, err := s.readSetting(c, buyChannelKey, &v); err != nil {
		return content.ChannelShopee, err
	}
	if v.Channel == content.ChannelShopify {
		return content.ChannelShopify, nil
	}
	return content.ChannelShopee, nil
}

func (s *server) shopifyHost(c *gin.Context) (string, error) {
	v := hostValue{Host: defaultShopifyHost}
	_, _, err := s.readSetting(c, shopifyHostKey, &v)
	return v.Host, err
}

// genderQuery reads ?gender=men|women (FR-141). Absent means every gender.
func genderQuery(c *gin.Context) (*string, bool) {
	g, present := c.GetQuery("gender")
	if !present {
		return nil, true
	}
	if g != "men" && g != "women" {
		respondError(c, http.StatusBadRequest, codeValidation, "Gender harus men atau women.", map[string]string{"gender": "men atau women"})
		return nil, false
	}
	return &g, true
}

type channelSetting struct {
	Channel   string    `json:"channel"`
	UpdatedAt time.Time `json:"updated_at"`
	UpdatedBy *string   `json:"updated_by"`
}

type hostSetting struct {
	Host      string    `json:"host"`
	UpdatedAt time.Time `json:"updated_at"`
	UpdatedBy *string   `json:"updated_by"`
}

func (s *server) channelSetting(c *gin.Context) (channelSetting, error) {
	out := channelSetting{Channel: content.ChannelShopee}
	var v channelValue
	row, found, err := s.readSetting(c, buyChannelKey, &v)
	if found && v.Channel == content.ChannelShopify {
		out.Channel = content.ChannelShopify
	}
	out.UpdatedAt, out.UpdatedBy = row.UpdatedAt, row.UpdatedBy
	return out, err
}

func (s *server) hostSetting(c *gin.Context) (hostSetting, error) {
	v := hostValue{Host: defaultShopifyHost}
	row, _, err := s.readSetting(c, shopifyHostKey, &v)
	return hostSetting{Host: v.Host, UpdatedAt: row.UpdatedAt, UpdatedBy: row.UpdatedBy}, err
}

func (s *server) saveSetting(c *gin.Context, key string, value any) (sqlc.SiteSetting, error) {
	raw, _ := json.Marshal(value)
	username := sessionOf(c).Username
	return s.q.SaveSetting(c, sqlc.SaveSettingParams{Key: key, Value: raw, UpdatedBy: &username})
}

func (s *server) adminPutBuyChannel(c *gin.Context) {
	var in struct {
		Channel string `json:"channel"`
	}
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxJSONBody)
	err := c.ShouldBindJSON(&in)
	if tooLarge(c, err) {
		return
	}
	if err != nil || (in.Channel != content.ChannelShopee && in.Channel != content.ChannelShopify) {
		msg := "Kanal harus shopee atau shopify."
		respondError(c, http.StatusBadRequest, codeValidation, msg, map[string]string{"channel": msg})
		return
	}
	row, err := s.saveSetting(c, buyChannelKey, channelValue{Channel: in.Channel})
	if err != nil {
		s.internalError(c, err)
		return
	}
	c.Set(auditEntityID, "buy-channel")
	c.JSON(http.StatusOK, channelSetting{Channel: in.Channel, UpdatedAt: row.UpdatedAt, UpdatedBy: row.UpdatedBy})
}

// A new host only affects links saved from now on, stored links keep their host (AC-28).
func (s *server) adminPutShopifyHost(c *gin.Context) {
	var in struct {
		Host string `json:"host"`
	}
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxJSONBody)
	err := c.ShouldBindJSON(&in)
	if tooLarge(c, err) {
		return
	}
	in.Host = strings.TrimSpace(in.Host)
	if err != nil || !content.ValidHost(in.Host) {
		msg := "Isi domain saja, huruf kecil, contoh novoidminds.id."
		respondError(c, http.StatusBadRequest, codeValidation, msg, map[string]string{"host": msg})
		return
	}
	row, err := s.saveSetting(c, shopifyHostKey, hostValue{Host: in.Host})
	if err != nil {
		s.internalError(c, err)
		return
	}
	c.Set(auditEntityID, "shopify-host")
	c.JSON(http.StatusOK, hostSetting{Host: in.Host, UpdatedAt: row.UpdatedAt, UpdatedBy: row.UpdatedBy})
}

type shopifyMissing struct {
	Techs   int `json:"techs"`
	Collabs int `json:"collabs"`
	Total   int `json:"total"`
}

// adminShopifyMissing counts buy slots the public site shows without a Shopify link: each cut
// of a visible tech (one slot for a tech without cuts) and each available collab (FR-155).
func (s *server) adminShopifyMissing(c *gin.Context) {
	rows, err := s.q.ListTechsByLang(c, sqlc.ListTechsByLangParams{Lang: content.LangID})
	if err != nil {
		s.internalError(c, err)
		return
	}
	links, err := s.q.ListTechLinks(c)
	if err != nil {
		s.internalError(c, err)
		return
	}
	collabs, err := s.q.ListCollabs(c, nil)
	if err != nil {
		s.internalError(c, err)
		return
	}
	var out shopifyMissing
	for _, t := range content.NewTechs(rows, links) {
		slots := make([]*string, 0, len(t.Fits))
		for i := range t.Fits {
			slots = append(slots, &t.Fits[i])
		}
		if len(slots) == 0 {
			slots = append(slots, nil)
		}
		for _, fit := range slots {
			if !hasShopify(t.Links, fit) {
				out.Techs++
			}
		}
	}
	for _, cb := range collabs {
		if cb.Available && (cb.UrlShopify == nil || *cb.UrlShopify == "") {
			out.Collabs++
		}
	}
	out.Total = out.Techs + out.Collabs
	c.JSON(http.StatusOK, out)
}

func hasShopify(links []content.TechLink, fit *string) bool {
	for _, l := range links {
		if l.Channel == content.ChannelShopify && content.SameFit(l.Fit, fit) {
			return true
		}
	}
	return false
}

type storeLink struct {
	Channel string  `json:"channel"`
	URL     *string `json:"url"`
}

// The store behind the hero button follows the switch like every buy button (D-02). Shopee has
// no url here, the frontend keeps the Shopee store address in VITE_SHOPEE_URL.
func (s *server) storeLink(c *gin.Context) {
	channel, err := s.buyChannel(c)
	if err != nil {
		s.internalError(c, err)
		return
	}
	out := storeLink{Channel: channel}
	if channel == content.ChannelShopify {
		host, err := s.shopifyHost(c)
		if err != nil {
			s.internalError(c, err)
			return
		}
		url := "https://" + host
		out.URL = &url
	}
	c.JSON(http.StatusOK, out)
}
