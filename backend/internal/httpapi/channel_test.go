package httpapi

import (
	"encoding/json"
	"net/http"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/No-Void-Minds/nvm-company-profile/backend/internal/content"
	"github.com/No-Void-Minds/nvm-company-profile/backend/internal/db/sqlc"
)

// shopifyDB is the seed with the switch on shopify and one Shopify link, for AEZY Regular only.
func shopifyDB(t *testing.T) fakeDB {
	t.Helper()
	db := seedDB(t)
	db["GetSetting"] = append(db["GetSetting"], sqlc.SiteSetting{
		Key: buyChannelKey, Value: []byte(`{"channel":"shopify"}`), UpdatedAt: time.Now(),
	})
	regular := "Regular"
	db["ListTechLinks"] = append(db["ListTechLinks"], sqlc.TechLink{
		TechKey: "aezy", Fit: &regular, Url: "https://novoidminds.id/products/aezy-regular", Sort: 1, Channel: "shopify",
	})
	return db
}

// AC-27: with the switch on shopify, a cut with a Shopify link goes there, the rest stays Shopee.
func TestPublicBuyLinksFollowSwitch(t *testing.T) {
	for _, tc := range []struct {
		name        string
		db          fakeDB
		wantRegular string
	}{
		{"shopee", seedDB(t), "shopee"},
		{"shopify", shopifyDB(t), "shopify"},
	} {
		rec := run(t, fakeServer(t, tc.db), specCase{method: http.MethodGet, path: "/api/techs", want: http.StatusOK})
		var techs []content.Tech
		if err := json.Unmarshal(rec.Body.Bytes(), &techs); err != nil {
			t.Fatal(err)
		}
		i := slices.IndexFunc(techs, func(tech content.Tech) bool { return tech.Key == "aezy" })
		if i < 0 {
			t.Fatalf("%s: aezy tidak ada", tc.name)
		}
		channels := map[string]string{}
		for _, l := range techs[i].Links {
			channels[*l.Fit] = l.Channel
		}
		if channels["Regular"] != tc.wantRegular || channels["Polo"] != "shopee" || len(techs[i].Links) != 2 {
			t.Errorf("%s: link aezy %+v", tc.name, techs[i].Links)
		}
	}
}

// FR-157: the switched endpoints are never served stale, the rest keeps the 60 second cache,
// and a locked site stays private on all of them.
func TestFreshCacheOnSwitchedEndpoints(t *testing.T) {
	open := fakeServer(t, seedDB(t))
	for _, path := range []string{"/api/techs", "/api/collabs", "/api/lab-stats"} {
		if got := run(t, open, specCase{method: http.MethodGet, path: path, want: http.StatusOK}).Header().Get("Cache-Control"); got != "no-cache" {
			t.Errorf("%s: Cache-Control %q", path, got)
		}
	}
	if got := run(t, open, specCase{method: http.MethodGet, path: "/api/gallery", want: http.StatusOK}).Header().Get("Cache-Control"); got != "public, max-age=60" {
		t.Errorf("gallery: Cache-Control %q", got)
	}
	locked := fakeServerGate(t, seedDB(t), true)
	if got := run(t, locked, specCase{method: http.MethodGet, path: "/api/techs", want: http.StatusOK}).Header().Get("Cache-Control"); got != "private, no-store" {
		t.Errorf("terkunci: Cache-Control %q", got)
	}
}

// FR-155, FR-147: every new admin change needs the CSRF token and lands in the audit log.
func TestNewAdminMutationsAuditedAndCSRF(t *testing.T) {
	r := fakeServer(t, seedDB(t))
	for _, tc := range []struct {
		method, path, body, entity string
	}{
		{http.MethodPut, "/api/admin/settings/buy-channel", `{"channel":"shopify"}`, "settings buy-channel"},
		{http.MethodPut, "/api/admin/settings/shopify-host", `{"host":"novoidminds.com"}`, "settings shopify-host"},
		{http.MethodPatch, "/api/admin/collabs/marvel", `{"genders":["men","women"]}`, "collabs marvel"},
	} {
		execLog = nil
		run(t, r, specCase{method: tc.method, path: tc.path, body: tc.body, headers: map[string]string{"Cookie": "nvm_compro_sid=" + validToken}, want: http.StatusForbidden})
		if len(execLog) != 0 {
			t.Errorf("%s tanpa CSRF menulis %v", tc.path, execLog)
		}
		run(t, r, specCase{method: tc.method, path: tc.path, body: tc.body, admin: true, want: http.StatusOK})
		if !slices.ContainsFunc(execLog, func(line string) bool {
			return strings.HasPrefix(line, "CreateAuditLog") && strings.Contains(line, tc.entity)
		}) {
			t.Errorf("%s tidak tercatat di audit log: %v", tc.path, execLog)
		}
	}
}

// D-02: the hero store link follows the switch, Shopee leaves the address to the frontend.
func TestStoreLinkFollowsSwitch(t *testing.T) {
	for _, tc := range []struct {
		db   fakeDB
		want string
	}{
		{seedDB(t), `{"channel":"shopee","url":null}`},
		{shopifyDB(t), `{"channel":"shopify","url":"https://novoidminds.id"}`},
	} {
		rec := run(t, fakeServer(t, tc.db), specCase{method: http.MethodGet, path: "/api/store", want: http.StatusOK})
		if got := strings.TrimSpace(rec.Body.String()); got != tc.want {
			t.Errorf("store: %s, seharusnya %s", got, tc.want)
		}
		if got := rec.Header().Get("Cache-Control"); got != "no-cache" {
			t.Errorf("store: Cache-Control %q", got)
		}
	}
}
