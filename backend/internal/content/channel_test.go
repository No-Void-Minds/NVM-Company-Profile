package content

import (
	"slices"
	"testing"

	"github.com/No-Void-Minds/nvm-company-profile/backend/internal/db/sqlc"
)

func fit(s string) *string { return &s }

// FR-153: Shopify wins only when the switch says so and the cut has a Shopify link.
func TestBuyLinks(t *testing.T) {
	links := []TechLink{
		{Fit: fit("Regular"), URL: "https://shopee.co.id/r", Channel: ChannelShopee},
		{Fit: fit("Regular"), URL: "https://novoidminds.id/r", Channel: ChannelShopify},
		{Fit: fit("Polo"), URL: "https://shopee.co.id/p", Channel: ChannelShopee},
		{Fit: fit("Boxy"), URL: "https://novoidminds.id/b", Channel: ChannelShopify},
	}
	urls := func(out []TechLink) []string {
		var u []string
		for _, l := range out {
			u = append(u, l.URL)
		}
		return u
	}
	if got := urls(BuyLinks(links, ChannelShopee)); !slices.Equal(got, []string{"https://shopee.co.id/r", "https://shopee.co.id/p"}) {
		t.Errorf("saklar shopee: %v", got)
	}
	got := BuyLinks(links, ChannelShopify)
	want := []string{"https://novoidminds.id/r", "https://shopee.co.id/p", "https://novoidminds.id/b"}
	if !slices.Equal(urls(got), want) {
		t.Errorf("saklar shopify: %v, seharusnya %v", urls(got), want)
	}
	if got[1].Channel != ChannelShopee {
		t.Errorf("Polo tanpa link Shopify harus tetap Shopee, dapat %q", got[1].Channel)
	}
	if len(BuyLinks(nil, ChannelShopify)) != 0 {
		t.Error("tanpa link sama sekali, tidak ada tombol")
	}
	noFit := []TechLink{{URL: "https://shopee.co.id/t", Channel: ChannelShopee}, {URL: "https://novoidminds.id/t", Channel: ChannelShopify}}
	if got := BuyLinks(noFit, ChannelShopify); len(got) != 1 || got[0].Channel != ChannelShopify {
		t.Errorf("tech tanpa cut: %+v", got)
	}
}

func TestNewCollab(t *testing.T) {
	shopee, shopify := "https://shopee.co.id/c", "https://novoidminds.id/c"
	for _, tc := range []struct {
		name             string
		url, urlShopify  *string
		channel, wantURL string
		wantChannel      string
	}{
		{"shopee", &shopee, &shopify, ChannelShopee, shopee, ChannelShopee},
		{"shopify", &shopee, &shopify, ChannelShopify, shopify, ChannelShopify},
		{"fallback", &shopee, nil, ChannelShopify, shopee, ChannelShopee},
		{"kosong", nil, nil, ChannelShopify, "", ""},
	} {
		got := NewCollab(sqlc.Collab{Key: "marvel", Url: tc.url, UrlShopify: tc.urlShopify, Genders: []string{"men"}}, tc.channel)
		gotURL, gotChannel := "", ""
		if got.URL != nil {
			gotURL, gotChannel = *got.URL, *got.Channel
		}
		if gotURL != tc.wantURL || gotChannel != tc.wantChannel {
			t.Errorf("%s: %q %q", tc.name, gotURL, gotChannel)
		}
	}
}

func TestCleanGenders(t *testing.T) {
	if got, ok := CleanGenders([]string{"women", "men", "men"}); !ok || !slices.Equal(got, []string{"men", "women"}) {
		t.Errorf("urutan dan duplikat: %v %v", got, ok)
	}
	for _, bad := range [][]string{nil, {}, {"kids"}, {"men", "MEN"}} {
		if _, ok := CleanGenders(bad); ok {
			t.Errorf("%v harus ditolak", bad)
		}
	}
}

func TestValidHostAndShopifyURL(t *testing.T) {
	for _, h := range []string{"novoidminds.id", "novoidminds.com", "toko.novoidminds.id", "my-store.myshopify.com"} {
		if !ValidHost(h) {
			t.Errorf("%s harus diterima", h)
		}
	}
	for _, h := range []string{"", "https://novoidminds.id", "novoidminds.id/", "novoidminds.id:443", "NOVOIDMINDS.ID", "novoidminds", "-a.id", "a .id"} {
		if ValidHost(h) {
			t.Errorf("%q harus ditolak", h)
		}
	}
	if err := ValidateShopifyURL("https://novoidminds.id/products/aezy?variant=1", "novoidminds.id"); err != nil {
		t.Error(err)
	}
	// AC-28: after the host changes, a link on the old host is refused
	for _, bad := range []string{"https://novoidminds.com/products/aezy", "http://novoidminds.id/x", "https://novoidminds.id@evil.com/x", "https://novoidminds.id.evil.com/x"} {
		if ValidateShopifyURL(bad, "novoidminds.id") == nil {
			t.Errorf("%s harus ditolak", bad)
		}
	}
}
