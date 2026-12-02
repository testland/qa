class Paginator
  def initialize(items, per_page:)
    @items = items
    @per_page = per_page
  end

  def page_count
    (@items.size.to_f / @per_page).ceil
  end

  def page(n)
    @items.slice((n - 1) * @per_page, @per_page) || []
  end
end
